import { WebSocketServer, type WebSocket, type RawData } from "ws";
import { env } from "./env.js";
import { DocumentPersistence } from "./services/persistence.js";
import { DocumentManager, type WSClient } from "./services/document-manager.js";
import { ChatService } from "./services/chat.js";
import type { ChatMessage } from "@repo/shared";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SyncSpace WebSocket Server
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const persistence = new DocumentPersistence();
const docManager = new DocumentManager(persistence);
const chatService = new ChatService();

const wss = new WebSocketServer({ port: env.WS_PORT });

console.log(`
╔══════════════════════════════════════════╗
║   SyncSpace WebSocket Server             ║
║   Port: ${env.WS_PORT}                            ║
║   Env:  ${env.NODE_ENV.padEnd(28)}║
╚══════════════════════════════════════════╝
`);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Connection handler
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

wss.on("connection", async (ws: WebSocket, req) => {
  // y-websocket sends: ws://host/<roomname>?params
  // The roomname (docId) is in the URL path, userId/userName are query params
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const pathDocId = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const docId = pathDocId || url.searchParams.get("docId");
  const userId = url.searchParams.get("userId");
  const userName = url.searchParams.get("userName") ?? "Anonymous";

  if (!docId || !userId) {
    ws.close(4000, "Missing docId or userId");
    return;
  }

  console.log(`[WS] Client connected: ${userName} (${userId}) → doc:${docId}`);

  // Initialize or retrieve the Yjs document
  await docManager.getOrCreateDoc(docId);

  const client: WSClient = { ws, userId, userName, documentId: docId };
  docManager.addClient(docId, client);

  // Send chat history
  const chatHistory = chatService.getHistory(docId);
  if (chatHistory.length > 0) {
    ws.send(JSON.stringify({ type: "chat-history", messages: chatHistory }));
  }

  // Send active users count
  broadcastPresenceCount(docId);

  // ━━━━ Message handling ━━━━
  ws.on("message", (rawData: RawData) => {
    try {
      // Try JSON first (chat messages, custom events)
      const text = rawData.toString();
      if (text.startsWith("{")) {
        const parsed = JSON.parse(text) as { type: string; [key: string]: unknown };
        handleJsonMessage(parsed, docId, userId, userName, ws);
        return;
      }
    } catch {
      // Not JSON — treat as binary Yjs protocol message
    }

    // Binary Yjs sync/awareness protocol
    const data =
      rawData instanceof ArrayBuffer ? new Uint8Array(rawData) : new Uint8Array(rawData as Buffer);

    docManager.handleMessage(docId, userId, data);
  });

  // ━━━━ Disconnect handling ━━━━
  ws.on("close", () => {
    console.log(`[WS] Client disconnected: ${userName} (${userId}) from doc:${docId}`);
    docManager.removeClient(docId, userId);
    broadcastPresenceCount(docId);
  });

  ws.on("error", (err) => {
    console.error(`[WS] Error for ${userName}:`, err.message);
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// JSON message handler (chat, document management)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function handleJsonMessage(
  msg: { type: string; [key: string]: unknown },
  docId: string,
  userId: string,
  userName: string,
  senderWs: WebSocket,
) {
  switch (msg.type) {
    case "chat-message": {
      const chatMsg: ChatMessage = {
        id: crypto.randomUUID(),
        userId,
        userName,
        content: String(msg.content ?? ""),
        timestamp: Date.now(),
        documentId: docId,
      };
      chatService.addMessage(chatMsg);
      // Broadcast to all clients in this document
      broadcastJson(docId, { type: "chat-message", message: chatMsg });
      break;
    }

    case "ping": {
      senderWs.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
      break;
    }

    default:
      console.warn(`[WS] Unknown message type: ${msg.type}`);
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Broadcast utilities
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function broadcastJson(docId: string, payload: object): void {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === client.OPEN) {
      // We use a simple approach: send to all connected clients
      // In a refined version, we'd track which clients are in which doc
      client.send(message);
    }
  });
}

function broadcastPresenceCount(docId: string): void {
  const count = docManager.getClientCount(docId);
  broadcastJson(docId, { type: "presence-count", docId, count });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Graceful shutdown
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function shutdown() {
  console.log("\n[Server] Shutting down gracefully...");
  wss.clients.forEach((client) => {
    client.close(1001, "Server shutting down");
  });
  wss.close(() => {
    console.log("[Server] Closed.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
