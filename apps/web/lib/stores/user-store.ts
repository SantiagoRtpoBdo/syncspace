import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getRandomColor, type User } from "@repo/shared";

interface UserState {
  user: User | null;
  setUser: (user: User) => void;
  initUser: (name?: string) => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,

      setUser: (user) => set({ user }),

      initUser: (name) => {
        const existing = get().user;
        if (existing) return;

        const newUser: User = {
          id: crypto.randomUUID(),
          name: name ?? `User-${Math.random().toString(36).slice(2, 6)}`,
          email: "",
          color: getRandomColor(),
          role: "editor",
        };
        set({ user: newUser });
      },
    }),
    {
      name: "syncspace-user",
    },
  ),
);
