"use client";

import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { IndexeddbPersistence } from "y-indexeddb";

interface YjsConnectionOptions {
  docId: string;
  userId: string;
  userName: string;
  userColor: string;
  wsUrl: string;
}

export interface YjsConnection {
  doc: Y.Doc;
  wsProvider: WebsocketProvider;
  indexeddbProvider: IndexeddbPersistence;
  destroy: () => void;
}

/**
 * Creates a Yjs document connection with:
 * - WebSocket provider for real-time sync
 * - IndexedDB provider for offline persistence
 * - Awareness for presence tracking
 */
export function createYjsConnection(options: YjsConnectionOptions): YjsConnection {
  const { docId, userId, userName, userColor, wsUrl } = options;

  const doc = new Y.Doc();

  // IndexedDB for offline-first persistence
  const indexeddbProvider = new IndexeddbPersistence(docId, doc);

  // WebSocket for real-time sync
  // y-websocket builds the URL as: serverUrl + '/' + roomname + '?' + params
  // So with wsUrl="ws://localhost:4000", roomname=docId, the final URL is:
  // ws://localhost:4000/<docId>?userId=xxx&userName=xxx
  const wsProvider = new WebsocketProvider(wsUrl, docId, doc, {
    connect: true,
    maxBackoffTime: 10000,
    params: {
      userId,
      userName,
    },
  });

  // Set awareness (presence) state
  wsProvider.awareness.setLocalStateField("user", {
    id: userId,
    name: userName,
    color: userColor,
    cursor: null,
  });

  // Connection status logging
  wsProvider.on("status", ({ status }: { status: string }) => {
    console.log(`[Yjs] WebSocket status: ${status}`);
  });

  indexeddbProvider.on("synced", () => {
    console.log("[Yjs] IndexedDB synced");
  });

  return {
    doc,
    wsProvider,
    indexeddbProvider,
    destroy: () => {
      wsProvider.awareness.setLocalState(null);
      wsProvider.destroy();
      indexeddbProvider.destroy();
      doc.destroy();
    },
  };
}
