import { create } from "zustand";

interface PresenceUser {
  id: string;
  name: string;
  color: string;
  cursor: { anchor: number; head: number } | null;
}

interface PresenceState {
  users: Map<number, PresenceUser>;
  connectionStatus: "connecting" | "connected" | "disconnected";
  setUsers: (users: Map<number, PresenceUser>) => void;
  setConnectionStatus: (status: "connecting" | "connected" | "disconnected") => void;
}

export const usePresenceStore = create<PresenceState>()((set) => ({
  users: new Map(),
  connectionStatus: "connecting",

  setUsers: (users) => set({ users }),

  setConnectionStatus: (status) => set({ connectionStatus: status }),
}));
