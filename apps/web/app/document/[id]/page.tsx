"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useUserStore, useChatStore, usePresenceStore, useDocumentStore } from "@/lib/stores";
import { createYjsConnection, type YjsConnection } from "@/lib/yjs";
import { CollaborativeEditor } from "@/components/editor/collaborative-editor";
import { ChatPanel } from "@/components/chat/chat-panel";
import { EditorHeader } from "@/components/layout/editor-header";
import type { ChatMessage } from "@repo/shared";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000";

export default function DocumentPage() {
  const params = useParams<{ id: string }>();
  const docId = params.id;
  const user = useUserStore((s) => s.user);
  const addChatMessage = useChatStore((s) => s.addMessage);
  const setChatMessages = useChatStore((s) => s.setMessages);
  const setPresenceUsers = usePresenceStore((s) => s.setUsers);
  const setConnectionStatus = usePresenceStore((s) => s.setConnectionStatus);
  const addDocument = useDocumentStore((s) => s.addDocument);
  const updateDocTitle = useDocumentStore((s) => s.updateDocTitle);
  const documents = useDocumentStore((s) => s.documents);

  const [connection, setConnection] = useState<YjsConnection | null>(null);
  const chatWsRef = useRef<WebSocket | null>(null);
  const [docTitle, setDocTitle] = useState("Untitled Document");
  const [uploadContent, setUploadContent] = useState<string | null>(null);

  // Check for uploaded file content
  useEffect(() => {
    if (!docId) return;
    const content = sessionStorage.getItem(`upload-content-${docId}`);
    if (content) {
      setUploadContent(content);
      sessionStorage.removeItem(`upload-content-${docId}`);
    }
  }, [docId]);

  // Load saved title
  useEffect(() => {
    const saved = documents.find((d) => d.id === docId);
    if (saved) {
      setDocTitle(saved.title);
    }
  }, [docId, documents]);

  // Register document
  useEffect(() => {
    if (!docId) return;
    // Check if there's a pending upload title
    const uploadTitle = sessionStorage.getItem(`upload-title-${docId}`);
    const title = uploadTitle || docTitle;
    if (uploadTitle) {
      setDocTitle(title);
      sessionStorage.removeItem(`upload-title-${docId}`);
    }
    addDocument({ id: docId, title, lastOpened: Date.now() });
  }, [docId, addDocument, docTitle]);

  // Handle title changes
  const handleTitleChange = useCallback(
    (title: string) => {
      setDocTitle(title);
      if (docId) updateDocTitle(docId, title);
    },
    [docId, updateDocTitle],
  );

  // ━━━━ Yjs connection lifecycle ━━━━
  useEffect(() => {
    if (!docId || !user) return;

    let cancelled = false;
    setConnectionStatus("connecting");

    const conn = createYjsConnection({
      docId,
      userId: user.id,
      userName: user.name,
      userColor: user.color,
      wsUrl: WS_URL,
    });

    // Track connection status — only update state if effect is still active
    conn.wsProvider.on("status", ({ status }: { status: string }) => {
      if (cancelled) return;
      if (status === "connected") {
        setConnectionStatus("connected");
        setConnection(conn);
      } else if (status === "disconnected") {
        setConnectionStatus("disconnected");
      }
    });

    // If the provider is already connected (e.g. reconnect scenario), set immediately
    if (conn.wsProvider.wsconnected) {
      setConnectionStatus("connected");
      setConnection(conn);
    }

    // Track awareness (presence)
    const awarenessHandler = () => {
      if (cancelled) return;
      const states = conn.wsProvider.awareness.getStates();
      const users = new Map<
        number,
        { id: string; name: string; color: string; cursor: { anchor: number; head: number } | null }
      >();

      states.forEach((state, clientId) => {
        if (state.user) {
          users.set(clientId, {
            id: state.user.id ?? String(clientId),
            name: state.user.name ?? "Anonymous",
            color: state.user.color ?? "#888",
            cursor: state.user.cursor ?? null,
          });
        }
      });

      setPresenceUsers(users);
    };

    conn.wsProvider.awareness.on("change", awarenessHandler);

    // ━━━━ Chat WebSocket (JSON layer on top of Yjs WSocket transport) ━━━━
    const chatWs = new WebSocket(
      `${WS_URL}/${encodeURIComponent(docId)}?userId=${encodeURIComponent(user.id)}&userName=${encodeURIComponent(user.name)}`,
    );

    chatWs.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string) as {
          type: string;
          message?: ChatMessage;
          messages?: ChatMessage[];
        };
        if (data.type === "chat-message" && data.message) {
          addChatMessage(data.message);
        } else if (data.type === "chat-history" && data.messages) {
          setChatMessages(data.messages);
        }
      } catch {
        // Binary Yjs message — ignore in chat handler
      }
    };

    chatWsRef.current = chatWs;

    return () => {
      cancelled = true;
      conn.wsProvider.awareness.off("change", awarenessHandler);
      conn.destroy();
      setConnection(null);
      chatWs.close();
      chatWsRef.current = null;
      setConnectionStatus("disconnected");
    };
  }, [docId, user, setConnectionStatus, setPresenceUsers, addChatMessage, setChatMessages]);

  // Send chat message
  const sendChatMessage = useCallback((content: string) => {
    if (chatWsRef.current?.readyState === WebSocket.OPEN) {
      chatWsRef.current.send(JSON.stringify({ type: "chat-message", content }));
    }
  }, []);

  // ━━━━ Loading state ━━━━
  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-muted-foreground">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Initializing user...
        </div>
      </div>
    );
  }

  if (!connection) {
    return (
      <div className="flex h-screen flex-col bg-background">
        <EditorHeader docTitle={docTitle} onTitleChange={handleTitleChange} />
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-4 text-muted-foreground">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm">Connecting to document...</p>
            <p className="text-xs opacity-50">Establishing real-time sync</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <EditorHeader docTitle={docTitle} onTitleChange={handleTitleChange} />

      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <CollaborativeEditor
            doc={connection.doc}
            provider={connection.wsProvider}
            userName={user.name}
            userColor={user.color}
            initialContent={uploadContent}
          />
        </div>
      </main>

      <ChatPanel sendMessage={sendChatMessage} />
    </div>
  );
}
