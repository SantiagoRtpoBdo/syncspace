"use client";

import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useDocumentStore, useUserStore } from "@/lib/stores";
import { useTheme } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, FileText, Moon, Sun, Sparkles, Clock, Trash2, Users, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { documents, removeDocument } = useDocumentStore();
  const user = useUserStore((s) => s.user);
  const { resolvedTheme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createNewDocument = useCallback(() => {
    const id = crypto.randomUUID();
    router.push(`/document/${id}`);
  }, [router]);

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const text = reader.result as string;
        const id = crypto.randomUUID();
        const title = file.name.replace(/\.(txt|md|html?)$/i, "");

        // Store the content temporarily so the document page can pick it up
        sessionStorage.setItem(`upload-content-${id}`, text);
        sessionStorage.setItem(`upload-title-${id}`, title);

        router.push(`/document/${id}`);
      };
      reader.readAsText(file);

      // Reset the input so the same file can be re-uploaded
      e.target.value = "";
    },
    [router],
  );

  const sortedDocs = [...documents].sort((a, b) => b.lastOpened - a.lastOpened);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">SyncSpace</h1>
              <p className="text-xs text-muted-foreground">Real-time collaboration</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <Badge variant="outline" className="hidden sm:flex gap-1.5">
                <Users className="h-3 w-3" />
                {user.name}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-4 py-10">
        {/* Hero section */}
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">Your Documents</h2>
          <p className="mx-auto max-w-md text-muted-foreground">
            Create and collaborate on documents in real-time with your team. Changes sync instantly
            across all connected users.
          </p>
        </div>

        {/* Actions */}
        <div className="mb-8 flex justify-center gap-3">
          <Button onClick={createNewDocument} size="lg" className="gap-2 shadow-lg">
            <Plus className="h-5 w-5" />
            New Document
          </Button>
          <Button
            onClick={() => fileInputRef.current?.click()}
            size="lg"
            variant="outline"
            className="gap-2 shadow-lg"
          >
            <Upload className="h-5 w-5" />
            Upload File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.html,.htm"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>

        {/* Document grid */}
        {sortedDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border py-20">
            <FileText className="mb-4 h-12 w-12 text-muted-foreground/40" />
            <h3 className="mb-2 text-lg font-medium text-muted-foreground">No documents yet</h3>
            <p className="mb-6 text-sm text-muted-foreground/60">
              Create a new document or upload an existing file to get started
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedDocs.map((doc) => (
              <div
                key={doc.id}
                className={cn(
                  "group relative flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md hover:border-primary/30 cursor-pointer",
                )}
                onClick={() => router.push(`/document/${doc.id}`)}
              >
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeDocument(doc.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <h3 className="mb-1 font-semibold line-clamp-1">
                  {doc.title || "Untitled Document"}
                </h3>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatRelativeTime(doc.lastOpened)}
                </div>

                <div className="mt-3 text-xs font-mono text-muted-foreground/50 truncate">
                  {doc.id.slice(0, 8)}...
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Share info */}
        <div className="mt-12 rounded-xl border border-border bg-muted/30 p-6 text-center">
          <h3 className="mb-2 font-semibold">Share & Collaborate</h3>
          <p className="text-sm text-muted-foreground">
            Share the document URL with anyone to start collaborating in real-time. Just copy the
            link from the browser address bar!
          </p>
        </div>
      </main>
    </div>
  );
}

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
