"use client";

/**
 * Single document row for the dashboard list.
 * Shows filename, status badge, created date, and a link to the detail page.
 * Keeps presentation separate from data fetching (parent provides the document).
 */

import Link from "next/link";
import type { Document, DocumentStatus } from "@/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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
    return new Date(iso).toLocaleDateString(undefined, {
      dateStyle: "medium",
    });
  } catch {
    return iso;
  }
}

interface DocumentCardProps {
  document: Document;
}

export function DocumentCard({ document }: DocumentCardProps) {
  const config = statusConfig[document.status];

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 py-4 pb-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
            <FileText className="h-5 w-5 text-muted-foreground" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium leading-tight text-foreground">
              {document.filename}
            </p>
            <p className="text-xs leading-tight text-muted-foreground">
              {formatDate(document.created_at)}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
            config.className
          )}
        >
          {config.label}
        </span>
      </CardHeader>
      <CardContent className="pt-0">
        {document.status === "failed" && document.error_message && (
          <p className="mb-3 text-sm text-destructive">
            {document.error_message}
          </p>
        )}
        <Button variant="ghost" size="sm" asChild className="w-full justify-between">
          <Link href={`/documents/${document.id}`} className="flex items-center justify-between gap-2">
            <span>View details</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
