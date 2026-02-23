"use client";

/**
 * Dashboard: three views (Dashboard = cards only, Documents = list + download, Timeline = timelines).
 * Protected route: redirect to /login if not authenticated.
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/useAuthStore";
import {
  fetchDocuments,
  uploadDocument,
  downloadDocument,
  fetchTimeline,
} from "@/lib/api";
import { DashboardSidebar, type DashboardView } from "@/components/DashboardSidebar";
import { UploadDropzone } from "@/components/UploadDropzone";
import { Timeline } from "@/components/Timeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Document, DocumentStatus, TimelineEvent } from "@/types";
import { Menu, Search, Upload, Download, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    setListError(null);
    fetchDocuments()
      .then(setDocuments)
      .catch((err: { response?: { status: number; data?: { detail?: string } } }) => {
        setDocuments([]);
        const detail = err.response?.data?.detail;
        const message =
          err.response?.status === 401 && typeof detail === "string"
            ? detail
            : "Failed to load documents. Try signing out and back in.";
        setListError(message);
      })
      .finally(() => setLoading(false));
  }, []);

  return { documents, loading, listError, refetch };
}

function getViewFromHash(): DashboardView {
  if (typeof window === "undefined") return "dashboard";
  const hash = window.location.hash.replace("#", "");
  if (hash === "documents") return "documents";
  if (hash === "timeline") return "timeline";
  return "dashboard";
}

const statusConfig: Record<
  DocumentStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
  processing: {
    label: "Processing",
    className: "bg-primary/15 text-primary",
  },
  completed: {
    label: "Completed",
    className: "bg-green-500/15 text-green-700 dark:text-green-400",
  },
  failed: {
    label: "Failed",
    className: "bg-destructive/15 text-destructive",
  },
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
  } catch {
    return iso;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isInitialized, clearSession } = useAuthStore();
  const { documents, loading, listError, refetch } = useDocuments();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeView, setActiveView] = useState<DashboardView>("dashboard");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync view with hash
  useEffect(() => {
    setActiveView(getViewFromHash());
    const onHashChange = () => setActiveView(getViewFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    refetch();
  }, [isInitialized, user, router, refetch]);

  // Load merged timeline when on Timeline view
  useEffect(() => {
    if (activeView !== "timeline" || documents.length === 0) {
      if (activeView !== "timeline") setTimelineEvents([]);
      return;
    }
    const completed = documents.filter((d) => d.status === "completed");
    if (completed.length === 0) {
      setTimelineEvents([]);
      setTimelineLoading(false);
      return;
    }
    setTimelineLoading(true);
    Promise.all(completed.map((d) => fetchTimeline(d.id)))
      .then((responses) => {
        const merged: TimelineEvent[] = [];
        responses.forEach((r) => {
          (r.events ?? []).forEach((e) => merged.push(e));
        });
        merged.sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        );
        setTimelineEvents(merged);
      })
      .catch(() => setTimelineEvents([]))
      .finally(() => setTimelineLoading(false));
  }, [activeView, documents]);

  async function handleLogout() {
    await supabase.auth.signOut();
    clearSession();
    router.replace("/login");
  }

  function handleUploadComplete(documentId: string) {
    setUploadError(null);
    refetch();
    router.push(`/documents/${documentId}`);
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadDocument(file);
      handleUploadComplete(result.id);
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : err instanceof Error
            ? err.message
            : "Upload failed";
      setUploadError(String(message));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDownload(doc: Document) {
    if (doc.status !== "completed") return;
    setDownloadingId(doc.id);
    try {
      const blob = await downloadDocument(doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.filename || "document.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setUploadError("Download not available for this document.");
    } finally {
      setDownloadingId(null);
    }
  }

  const totalDocuments = documents.length;
  const ready = documents.filter((d) => d.status === "completed").length;
  const inProgress = documents.filter(
    (d) => d.status === "pending" || d.status === "processing"
  ).length;

  const filteredDocuments = searchQuery.trim()
    ? documents.filter((d) =>
        d.filename.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : documents;

  if (!isInitialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen min-h-[100dvh] bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      <div
        className={`
          fixed inset-y-0 left-0 z-50 h-full min-h-[100dvh] transform transition-transform duration-200 ease-out lg:relative lg:h-full lg:min-h-0 lg:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <DashboardSidebar
          activeView={activeView}
          onSignOut={handleLogout}
          onNavigate={(view) => {
            setActiveView(view);
            setSidebarOpen(false);
          }}
        />
      </div>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="relative w-full min-w-0 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 shrink-0 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search data..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-lg border-border bg-muted/30 pl-9 pr-3"
                aria-label="Search documents"
              />
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={handleFileSelected}
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="h-10 shrink-0 gap-2 rounded-lg bg-primary px-4 text-primary-foreground hover:bg-primary/90"
          >
            {uploading ? (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <Upload className="h-4 w-4 shrink-0" />
            )}
            <span className="whitespace-nowrap">Upload</span>
          </Button>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-4xl space-y-8 p-4 sm:p-6 lg:p-8">
            {/* ---------- Dashboard view: only cards ---------- */}
            {activeView === "dashboard" && (
              <>
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    Dashboard
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Quick overview of your activities
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Total Documents
                    </p>
                    <p className="mt-2 text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                      {loading ? "—" : totalDocuments}
                    </p>
                  </div>
                  <div className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Ready
                    </p>
                    <p className="mt-2 text-2xl font-bold leading-tight text-green-600 dark:text-green-400 sm:text-3xl">
                      {loading ? "—" : ready}
                    </p>
                  </div>
                  <div className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      In Progress
                    </p>
                    <p className="mt-2 text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                      {loading ? "—" : inProgress}
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* ---------- Documents view: list with status + download ---------- */}
            {activeView === "documents" && (
              <>
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    Documents
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    All your documents with status. Upload and download when ready.
                  </p>
                </div>
                <section className="space-y-3">
                  <h2 className="text-lg font-medium text-foreground">Upload document</h2>
                  <UploadDropzone
                    onUploadComplete={handleUploadComplete}
                    onError={setUploadError}
                  />
                  {uploadError && (
                    <p className="text-sm text-destructive" role="alert">
                      {uploadError}
                    </p>
                  )}
                </section>
                <section className="space-y-3">
                  <h2 className="text-lg font-medium text-foreground">All documents</h2>
                  {listError && (
                    <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {listError}
                    </div>
                  )}
                  {loading ? (
                    <div className="flex justify-center py-12">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    </div>
                  ) : filteredDocuments.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border py-12 text-center text-muted-foreground">
                      {searchQuery.trim()
                        ? "No documents match your search."
                        : "No documents yet. Upload a PDF above."}
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {filteredDocuments.map((doc) => {
                        const config = statusConfig[doc.status];
                        return (
                          <li key={doc.id}>
                            <Card className="transition-shadow hover:shadow-md">
                              <CardHeader className="flex flex-col gap-3 space-y-0 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                                    <FileText className="h-5 w-5 text-muted-foreground" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-foreground">
                                      {doc.filename}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatDate(doc.created_at)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                  <span
                                    className={cn(
                                      "rounded-full px-2.5 py-0.5 text-xs font-medium",
                                      config.className
                                    )}
                                  >
                                    {config.label}
                                  </span>
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link href={`/documents/${doc.id}`}>
                                      View timeline
                                    </Link>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1.5"
                                    disabled={doc.status !== "completed" || downloadingId === doc.id}
                                    onClick={() => handleDownload(doc)}
                                  >
                                    {downloadingId === doc.id ? (
                                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                                    ) : (
                                      <Download className="h-4 w-4 shrink-0" />
                                    )}
                                    Download
                                  </Button>
                                </div>
                              </CardHeader>
                            </Card>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </>
            )}

            {/* ---------- Timeline view: merged timelines ---------- */}
            {activeView === "timeline" && (
              <>
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    Timeline
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Chronological events from all completed documents.
                  </p>
                </div>
                {timelineLoading ? (
                  <div className="flex justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : (
                  <Timeline events={timelineEvents} />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
