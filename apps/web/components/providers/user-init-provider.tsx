"use client";

import { useEffect } from "react";
import { useUserStore } from "@/lib/stores";

/**
 * Initializes user on mount (generates random user if none persisted).
 * Wraps children — no visible UI.
 */
export function UserInitProvider({ children }: { children: React.ReactNode }) {
  const initUser = useUserStore((s) => s.initUser);

  useEffect(() => {
    initUser();
  }, [initUser]);

  return <>{children}</>;
}
