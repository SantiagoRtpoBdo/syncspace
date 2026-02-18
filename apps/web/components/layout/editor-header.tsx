"use client";

import { useTheme } from "@/components/providers/theme-provider";
import { PresenceAvatars } from "@/components/presence/presence-avatars";
import { ConnectionStatus } from "@/components/presence/connection-status";
import { Button } from "@/components/ui/button";
import { Moon, Sun, ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";

interface EditorHeaderProps {
  docTitle: string;
  onTitleChange: (title: string) => void;
}

export function EditorHeader({ docTitle, onTitleChange }: EditorHeaderProps) {
  const { setTheme, resolvedTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-4 gap-4">
        {/* Left section */}
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/">
            <Button variant="ghost" size="icon" className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-primary" />
            <input
              type="text"
              value={docTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              className="bg-transparent text-sm font-medium outline-none border-none focus:ring-0 min-w-0 w-full max-w-[200px] sm:max-w-[300px] truncate"
              placeholder="Untitled Document"
            />
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-3 shrink-0">
          <ConnectionStatus />
          <PresenceAvatars />

          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="h-9 w-9"
          >
            {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
