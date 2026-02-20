"use client";

/**
 * Dashboard: list documents and upload new ones.
 * Protected route: redirect to /login if not authenticated.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/useAuthStore";
import { fetchDocuments } from "@/lib/api";
import { DocumentCard } from "@/components/DocumentCard";
import { UploadDropzone } from "@/components/UploadDropzone";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Document } from "@/types";
import { LogOut, Menu } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isInitialized, clearSession } = useAuthStore();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setListError(null);
    fetchDocuments()
      .then((list) => {
        if (!cancelled) setDocuments(list);
      })
      .catch((err: { response?: { status: number; data?: { detail?: string } } }) => {
        if (!cancelled) {
          setDocuments([]);
          const detail = err.response?.data?.detail;
          const message =
            err.response?.status === 401 && typeof detail === "string"
              ? detail
              : "Failed to load documents. Try signing out and back in.";
          setListError(message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isInitialized, user, router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    clearSession();
    router.replace("/login");
  }

  function handleUploadComplete(documentId: string) {
    setUploadError(null);
    router.push(`/documents/${documentId}`);
  }

  if (!isInitialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-14 items-center justify-between px-4">
          <Link href="/dashboard" className="font-semibold">
            Legal Timeline
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="User menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl space-y-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">
            Upload PDFs and view extracted timelines.
          </p>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-medium">Upload document</h2>
          <UploadDropzone
            onUploadComplete={handleUploadComplete}
            onError={setUploadError}
          />
          {uploadError && (
            <p className="mt-2 text-sm text-destructive" role="alert">
              {uploadError}
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-medium">Your documents</h2>
          {listError && (
            <div
              className="mb-4 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {listError}
            </div>
          )}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : documents.length === 0 ? (
            <p className="rounded-lg border border-dashed py-12 text-center text-muted-foreground">
              No documents yet. Upload a PDF above to get started.
            </p>
          ) : (
            <ul className="space-y-4">
              {documents.map((doc) => (
                <li key={doc.id}>
                  <DocumentCard document={doc} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
