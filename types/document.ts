/**
 * Document types aligned with backend API responses.
 * Backend returns: id, filename, status, created_at, error_message (optional).
 */

export type DocumentStatus = "pending" | "processing" | "completed" | "failed";

export interface Document {
  id: string;
  filename: string;
  status: DocumentStatus;
  created_at: string;
  error_message?: string | null;
}

export interface DocumentListResponse {
  documents: Document[];
}

export interface DocumentUploadResponse {
  id: string;
  filename: string;
  status: DocumentStatus;
  message: string;
}
