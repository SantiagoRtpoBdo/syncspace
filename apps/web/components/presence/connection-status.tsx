"use client";

import { usePresenceStore } from "@/lib/stores";
import { Badge } from "@/components/ui/badge";
import { Wifi, WifiOff, Loader2 } from "lucide-react";

export function ConnectionStatus() {
  const status = usePresenceStore((s) => s.connectionStatus);

  return (
    <Badge
      variant={
        status === "connected" ? "success" : status === "connecting" ? "warning" : "destructive"
      }
      className="flex items-center gap-1.5"
    >
      {status === "connected" && <Wifi className="h-3 w-3" />}
      {status === "connecting" && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === "disconnected" && <WifiOff className="h-3 w-3" />}
      <span className="capitalize">{status}</span>
    </Badge>
  );
}
