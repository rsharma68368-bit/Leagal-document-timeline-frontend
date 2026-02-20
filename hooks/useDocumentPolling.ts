"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { fetchDocument } from "@/lib/api";
import type { Document, DocumentStatus } from "@/types";

const TERMINAL_STATUSES: DocumentStatus[] = ["completed", "failed"];
const POLL_INTERVAL_MS = 3000;

/**
 * Polls GET /documents/{id} every 3 seconds until status is completed or failed.
 *
 * Why polling: The backend processes documents in the background. We don't have
 * WebSockets or SSE in the spec, so the client polls. This hook encapsulates
 * the interval and stops when the document reaches a terminal state to avoid
 * unnecessary re-renders and API calls.
 *
 * Returns: { document, loading, error, refetch }. refetch allows manual refresh
 * without waiting for the next interval.
 */
export function useDocumentPolling(documentId: string | null) {
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchDoc = useCallback(async () => {
    if (!documentId) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const data = await fetchDocument(documentId);
      setDocument(data);
      if (TERMINAL_STATUSES.includes(data.status)) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to load document";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (!documentId) {
      setDocument(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setDocument(null);
    setError(null);
    fetchDoc();

    intervalRef.current = setInterval(fetchDoc, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [documentId, fetchDoc]);

  return { document, loading, error, refetch: fetchDoc };
}
