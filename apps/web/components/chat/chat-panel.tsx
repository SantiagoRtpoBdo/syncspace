"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useChatStore, useUserStore } from "@/lib/stores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { X, Send, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  sendMessage: (content: string) => void;
}

export function ChatPanel({ sendMessage }: ChatPanelProps) {
  const { messages, isOpen, unreadCount, toggleChat, closeChat } = useChatStore();
  const user = useUserStore((s) => s.user);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, scrollToBottom]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Toggle button */}
      {!isOpen && (
        <button
          onClick={toggleChat}
          className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110 cursor-pointer"
        >
          <MessageCircle className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Chat panel */}
      <div
        className={cn(
          "fixed bottom-0 right-0 z-50 flex h-[500px] w-[380px] flex-col rounded-tl-xl border border-border bg-card shadow-2xl transition-transform duration-300 max-sm:w-full max-sm:h-full max-sm:rounded-none",
          isOpen ? "translate-y-0" : "translate-y-full",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">Chat</h3>
            <span className="text-xs text-muted-foreground">({messages.length})</span>
          </div>
          <Button variant="ghost" size="icon" onClick={closeChat} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-3">
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No messages yet. Say hello!
            </div>
          )}
          <div className="space-y-3">
            {messages.map((msg) => {
              const isMe = msg.userId === user?.id;
              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-2", isMe ? "flex-row-reverse" : "flex-row")}
                >
                  {!isMe && (
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="text-[10px]" bgColor={undefined}>
                        {msg.userName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      "max-w-[70%] rounded-lg px-3 py-2 text-sm",
                      isMe ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                    )}
                  >
                    {!isMe && (
                      <p className="mb-0.5 text-[10px] font-semibold opacity-70">{msg.userName}</p>
                    )}
                    <p className="break-words">{msg.content}</p>
                    <p
                      className={cn(
                        "mt-1 text-[10px] opacity-50",
                        isMe ? "text-right" : "text-left",
                      )}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border p-3">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className="flex-1"
              autoComplete="off"
            />
            <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
