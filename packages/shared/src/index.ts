// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// @repo/shared — Shared types & constants
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type UserRole = "editor" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  color: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface CursorPosition {
  userId: string;
  anchor: number;
  head: number;
}

export interface PresenceState {
  user: User;
  cursor: CursorPosition | null;
  lastActive: number;
  isOnline: boolean;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: number;
  documentId: string;
}

export interface Document {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  ownerId: string;
}

export interface DocumentPermission {
  documentId: string;
  userId: string;
  role: UserRole;
}

// WebSocket message types
export const WS_EVENTS = {
  // Connection
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  ERROR: "error",

  // Document sync (Yjs)
  SYNC_STEP_1: "sync-step-1",
  SYNC_STEP_2: "sync-step-2",
  SYNC_UPDATE: "sync-update",

  // Awareness / Presence
  AWARENESS_UPDATE: "awareness-update",

  // Chat
  CHAT_MESSAGE: "chat-message",
  CHAT_HISTORY: "chat-history",

  // Document management
  DOC_CREATE: "doc-create",
  DOC_LIST: "doc-list",
  DOC_JOIN: "doc-join",
  DOC_LEAVE: "doc-leave",
} as const;

export type WsEventType = (typeof WS_EVENTS)[keyof typeof WS_EVENTS];

// Presence colors palette for users
export const PRESENCE_COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#45B7D1",
  "#96CEB4",
  "#FFEAA7",
  "#DDA0DD",
  "#98D8C8",
  "#F7DC6F",
  "#BB8FCE",
  "#85C1E9",
  "#F0B27A",
  "#82E0AA",
] as const;

export function getRandomColor(): string {
  return PRESENCE_COLORS[Math.floor(Math.random() * PRESENCE_COLORS.length)]!;
}

export function generateId(): string {
  return crypto.randomUUID();
}
