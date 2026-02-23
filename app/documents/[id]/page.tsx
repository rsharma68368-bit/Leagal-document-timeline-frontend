"use client";

/**
 * Document detail page: shows status and, when completed, the timeline.
 * Uses useDocumentPolling to poll every 3s until status is completed or failed;
 * then if completed, fetches timeline once and renders Timeline component.
 */

import { useCallback, useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import { useDocumentPolling } from "@/hooks/useDocumentPolling";
import { fetchTimeline } from "@/lib/api";
import { Timeline } from "@/components/Timeline";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TimelineResponse } from "@/types";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";

export default function DocumentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : null;
  const { user, isInitialized } = useAuthStore();
  const { document, loading, error, refetch } = useDocumentPolling(id);
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.replace("/login");
      return;
    }
  }, [isInitialized, user, router]);

  const loadTimeline = useCallback(() => {
    if (!id) return;
    setTimelineError(null);
    setTimelineLoading(true);
    fetchTimeline(id)
      .then((data) => {
        setTimeline(data);
      })
      .catch((err: { response?: { status: number } }) => {
        const is404 = err?.response?.status === 404;
        setTimelineError(
          is404
            ? "Timeline not ready yet. Try again in a moment."
            : "Failed to load timeline"
        );
      })
      .finally(() => {
        setTimelineLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (!id || document?.status !== "completed") return;
    loadTimeline();
  }, [id, document?.status, loadTimeline]);

  if (!isInitialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!id) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <p className="text-destructive">Invalid document ID.</p>
        <Button variant="link" asChild className="mt-2">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container mx-auto flex h-14 max-w-4xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="font-semibold tracking-tight text-foreground">
            Document OS
          </Link>
          <Button variant="ghost" size="sm" asChild className="gap-1.5">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to</span> Dashboard
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {loading && !document ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Loading document…</p>
          </div>
        ) : error ? (
          <Card className="border-destructive/50">
            <CardContent className="pt-6">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : !document ? (
          <p className="text-muted-foreground">Document not found.</p>
        ) : (
          <>
            <Card className="mb-8">
              <CardHeader className="flex flex-row items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="text-lg">{document.filename}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Status:{" "}
                    <span
                      className={
                        document.status === "completed"
                          ? "text-green-600 dark:text-green-400"
                          : document.status === "failed"
                            ? "text-destructive"
                            : ""
                      }
                    >
                      {document.status}
                    </span>
                  </p>
                  {document.status === "processing" && (
                    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Extracting timeline…
                    </p>
                  )}
                  {document.status === "failed" && document.error_message && (
                    <p className="mt-1 text-sm text-destructive">
                      {document.error_message}
                    </p>
                  )}
                </div>
              </CardHeader>
            </Card>

            {document.status === "completed" && (
              <section>
                <h2 className="mb-4 text-xl font-semibold">Timeline</h2>
                {timelineLoading && !timeline ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : timelineError ? (
                  <div className="space-y-2">
                    <p className="text-destructive">{timelineError}</p>
                    <Button variant="outline" size="sm" onClick={loadTimeline}>
                      Retry
                    </Button>
                  </div>
                ) : timeline ? (
                  <Timeline events={timeline.events ?? []} />
                ) : null}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
