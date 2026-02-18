"use client";

import { usePresenceStore } from "@/lib/stores";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function PresenceAvatars() {
  const users = usePresenceStore((s) => s.users);

  const userList = Array.from(users.values());

  if (userList.length === 0) return null;

  return (
    <div className="flex items-center -space-x-2">
      {userList.slice(0, 5).map((u) => (
        <Tooltip key={u.id} content={u.name}>
          <Avatar
            className={cn("ring-2 ring-background transition-transform hover:scale-110 hover:z-10")}
          >
            <AvatarFallback bgColor={u.color}>{getInitials(u.name)}</AvatarFallback>
          </Avatar>
        </Tooltip>
      ))}
      {userList.length > 5 && (
        <Avatar className="ring-2 ring-background">
          <AvatarFallback className="bg-muted text-muted-foreground text-xs">
            +{userList.length - 5}
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}
