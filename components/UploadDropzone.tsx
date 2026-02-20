"use client";

/**
 * Drag-and-drop file upload using react-dropzone.
 * Accepts only PDFs; on drop/select we call the backend POST /documents and
 * optionally pass the created document id to the parent (e.g. to redirect).
 *
 * Separation of components: This component only handles UI and file selection;
 * the actual API call and loading/error state can be lifted to the parent so
 * the dashboard can refetch the document list after upload. We keep upload
 * logic here for simplicity and expose onUploadComplete(docId).
 */

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { uploadDocument } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileUp, Loader2 } from "lucide-react";

interface UploadDropzoneProps {
  onUploadComplete?: (documentId: string) => void;
  onError?: (message: string) => void;
  className?: string;
}

const MAX_SIZE_MB = 50;
const ACCEPT = { "application/pdf": [".pdf"] };

export function UploadDropzone({
  onUploadComplete,
  onError,
  className,
}: UploadDropzoneProps) {
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      setUploading(true);
      try {
        const result = await uploadDocument(file);
        onUploadComplete?.(result.id);
      } catch (err) {
        const message =
          err && typeof err === "object" && "response" in err
            ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
            : err instanceof Error
              ? err.message
              : "Upload failed";
        onError?.(String(message));
      } finally {
        setUploading(false);
      }
    },
    [onUploadComplete, onError]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPT,
    maxFiles: 1,
    maxSize: MAX_SIZE_MB * 1024 * 1024,
    disabled: uploading,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-6 transition-colors hover:border-primary/50 hover:bg-muted/50",
        isDragActive && "border-primary bg-muted/50",
        uploading && "cursor-not-allowed opacity-70",
        className
      )}
    >
      <input {...getInputProps()} aria-label="Upload PDF" />
      {uploading ? (
        <>
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Uploading…</p>
        </>
      ) : (
        <>
          <FileUp className="h-10 w-10 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            {isDragActive
              ? "Drop the PDF here"
              : "Drag and drop a PDF here, or click to select"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Max {MAX_SIZE_MB} MB. Only PDF files.
          </p>
        </>
      )}
    </div>
  );
}
