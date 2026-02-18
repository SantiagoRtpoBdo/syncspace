import type { ChatMessage } from "@repo/shared";

/**
 * In-memory chat storage with per-document message history.
 * In production, replace with Redis Streams or a database.
 */
export class ChatService {
  private messages: Map<string, ChatMessage[]> = new Map();
  private readonly maxPerDoc = 200;

  addMessage(msg: ChatMessage): void {
    const docMessages = this.messages.get(msg.documentId) ?? [];
    docMessages.push(msg);

    // Trim to keep latest messages only
    if (docMessages.length > this.maxPerDoc) {
      docMessages.splice(0, docMessages.length - this.maxPerDoc);
    }

    this.messages.set(msg.documentId, docMessages);
  }

  getHistory(documentId: string, limit = 50): ChatMessage[] {
    const docMessages = this.messages.get(documentId) ?? [];
    return docMessages.slice(-limit);
  }

  clearDocument(documentId: string): void {
    this.messages.delete(documentId);
  }
}
