import * as Y from "yjs";
import * as syncProtocol from "y-protocols/sync";
import * as awarenessProtocol from "y-protocols/awareness";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import type { WebSocket } from "ws";
import { DocumentPersistence } from "./persistence.js";

// Message types matching y-websocket protocol
const messageSync = 0;
const messageAwareness = 1;

export interface WSClient {
  ws: WebSocket;
  userId: string;
  userName: string;
  documentId: string;
}

interface YjsDocument {
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  clients: Map<string, WSClient>;
  saveTimeout: ReturnType<typeof setTimeout> | null;
}

/**
 * Core Yjs document manager.
 * Manages document lifecycle, sync protocol, awareness state,
 * and wires persistence to auto-save on updates.
 */
export class DocumentManager {
  private documents = new Map<string, YjsDocument>();
  private persistence: DocumentPersistence;
  private readonly SAVE_DEBOUNCE_MS = 2000;

  constructor(persistence: DocumentPersistence) {
    this.persistence = persistence;
  }

  async getOrCreateDoc(docName: string): Promise<YjsDocument> {
    let yjsDoc = this.documents.get(docName);
    if (yjsDoc) return yjsDoc;

    const doc = new Y.Doc();
    const awareness = new awarenessProtocol.Awareness(doc);

    // Load persisted state
    const persistedState = await this.persistence.load(docName);
    if (persistedState) {
      Y.applyUpdate(doc, persistedState);
      console.log(`[DocManager] Loaded persisted state for "${docName}"`);
    }

    // Auto-save on updates (debounced)
    yjsDoc = {
      doc,
      awareness,
      clients: new Map(),
      saveTimeout: null,
    };

    doc.on("update", () => {
      this.debounceSave(docName, yjsDoc!);
    });

    // Clean up awareness when clients disconnect
    awareness.on(
      "update",
      ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }) => {
        const changedClients = added.concat(updated, removed);
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, messageAwareness);
        encoding.writeVarUint8Array(
          encoder,
          awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients),
        );
        const message = encoding.toUint8Array(encoder);
        this.broadcast(docName, message);
      },
    );

    this.documents.set(docName, yjsDoc);
    console.log(`[DocManager] Created document "${docName}"`);
    return yjsDoc;
  }

  addClient(docName: string, client: WSClient): void {
    const yjsDoc = this.documents.get(docName);
    if (!yjsDoc) return;

    yjsDoc.clients.set(client.userId, client);
    console.log(
      `[DocManager] Client "${client.userName}" joined "${docName}" (${yjsDoc.clients.size} total)`,
    );

    // Send sync step 1
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, yjsDoc.doc);
    this.send(client, encoding.toUint8Array(encoder));

    // Send current awareness states
    const awarenessStates = yjsDoc.awareness.getStates();
    if (awarenessStates.size > 0) {
      const awarenessEncoder = encoding.createEncoder();
      encoding.writeVarUint(awarenessEncoder, messageAwareness);
      encoding.writeVarUint8Array(
        awarenessEncoder,
        awarenessProtocol.encodeAwarenessUpdate(
          yjsDoc.awareness,
          Array.from(awarenessStates.keys()),
        ),
      );
      this.send(client, encoding.toUint8Array(awarenessEncoder));
    }
  }

  removeClient(docName: string, userId: string): void {
    const yjsDoc = this.documents.get(docName);
    if (!yjsDoc) return;

    const client = yjsDoc.clients.get(userId);
    if (client) {
      yjsDoc.clients.delete(userId);
      awarenessProtocol.removeAwarenessStates(yjsDoc.awareness, [yjsDoc.doc.clientID], null);
      console.log(
        `[DocManager] Client "${client.userName}" left "${docName}" (${yjsDoc.clients.size} remaining)`,
      );
    }

    // Garbage collect empty documents (but persist first)
    if (yjsDoc.clients.size === 0) {
      this.forceSave(docName, yjsDoc);
      // Keep in memory for a while for quick rejoin
      setTimeout(() => {
        const current = this.documents.get(docName);
        if (current && current.clients.size === 0) {
          current.doc.destroy();
          current.awareness.destroy();
          this.documents.delete(docName);
          console.log(`[DocManager] Garbage collected document "${docName}"`);
        }
      }, 30000);
    }
  }

  handleMessage(docName: string, userId: string, data: Uint8Array): void {
    const yjsDoc = this.documents.get(docName);
    if (!yjsDoc) return;

    const decoder = decoding.createDecoder(data);
    const messageType = decoding.readVarUint(decoder);

    switch (messageType) {
      case messageSync: {
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, messageSync);
        syncProtocol.readSyncMessage(decoder, encoder, yjsDoc.doc, null);
        const message = encoding.toUint8Array(encoder);
        // If the encoder has content beyond the message type, send it back
        if (encoding.length(encoder) > 1) {
          const client = yjsDoc.clients.get(userId);
          if (client) {
            this.send(client, message);
          }
        }
        break;
      }
      case messageAwareness: {
        awarenessProtocol.applyAwarenessUpdate(
          yjsDoc.awareness,
          decoding.readVarUint8Array(decoder),
          null,
        );
        break;
      }
    }
  }

  getClientCount(docName: string): number {
    return this.documents.get(docName)?.clients.size ?? 0;
  }

  getActiveDocuments(): string[] {
    return Array.from(this.documents.keys());
  }

  private broadcast(docName: string, message: Uint8Array, excludeUserId?: string): void {
    const yjsDoc = this.documents.get(docName);
    if (!yjsDoc) return;

    for (const [uid, client] of yjsDoc.clients) {
      if (uid !== excludeUserId) {
        this.send(client, message);
      }
    }
  }

  private send(client: WSClient, message: Uint8Array): void {
    if (client.ws.readyState === client.ws.OPEN) {
      client.ws.send(message);
    }
  }

  private debounceSave(docName: string, yjsDoc: YjsDocument): void {
    if (yjsDoc.saveTimeout) {
      clearTimeout(yjsDoc.saveTimeout);
    }
    yjsDoc.saveTimeout = setTimeout(() => {
      this.forceSave(docName, yjsDoc);
    }, this.SAVE_DEBOUNCE_MS);
  }

  private forceSave(docName: string, yjsDoc: YjsDocument): void {
    if (yjsDoc.saveTimeout) {
      clearTimeout(yjsDoc.saveTimeout);
      yjsDoc.saveTimeout = null;
    }
    const state = Y.encodeStateAsUpdate(yjsDoc.doc);
    this.persistence.save(docName, state).catch((err) => {
      console.error(`[DocManager] Failed to save "${docName}":`, err);
    });
  }
}
