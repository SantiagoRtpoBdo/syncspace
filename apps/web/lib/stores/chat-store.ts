import { create } from "zustand";
import type { ChatMessage } from "@repo/shared";

interface ChatState {
  messages: ChatMessage[];
  isOpen: boolean;
  unreadCount: number;
  addMessage: (msg: ChatMessage) => void;
  setMessages: (msgs: ChatMessage[]) => void;
  toggleChat: () => void;
  openChat: () => void;
  closeChat: () => void;
  resetUnread: () => void;
}

export const useChatStore = create<ChatState>()((set, get) => ({
  messages: [],
  isOpen: false,
  unreadCount: 0,

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, msg],
      unreadCount: state.isOpen ? 0 : state.unreadCount + 1,
    })),

  setMessages: (msgs) => set({ messages: msgs }),

  toggleChat: () =>
    set((state) => ({
      isOpen: !state.isOpen,
      unreadCount: !state.isOpen ? 0 : state.unreadCount,
    })),

  openChat: () => set({ isOpen: true, unreadCount: 0 }),

  closeChat: () => set({ isOpen: false }),

  resetUnread: () => set({ unreadCount: 0 }),
}));
