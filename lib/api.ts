/**
 * Central API client for the Legal Timeline backend.
 *
 * All requests attach the Supabase JWT from getSessionToken() so the backend
 * can validate the user. Base URL is from NEXT_PUBLIC_API_URL (e.g. http://localhost:8000).
 *
 * Why Axios: Interceptors let us attach the token once and handle 401 (redirect to login)
 * in one place. Alternatives: fetch with a wrapper would work too.
 */

import axios, { AxiosError } from "axios";
import { getSessionToken } from "./supabase";
import type {
  Document,
  DocumentListResponse,
  DocumentUploadResponse,
  TimelineResponse,
} from "@/types";

const baseURL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export const api = axios.create({
  baseURL,
});

/**
 * Attach Bearer token to every request. For FormData (file upload), do not set
 * Content-Type so the browser sends multipart/form-data with the correct boundary.
 */
api.interceptors.request.use(async (config) => {
  const token = await getSessionToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

/**
 * On 401, the backend has rejected our token (expired or invalid).
 * We could redirect to /login here; for now we let the caller handle it
 * so that auth pages don't trigger redirects. Protected routes use the
 * auth store and redirect in the component/layout.
 */
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Optionally clear local state or trigger logout in Zustand
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth-required"));
      }
    }
    return Promise.reject(error);
  }
);

// --- Document APIs ---

export async function fetchDocuments(): Promise<Document[]> {
  const { data } = await api.get<DocumentListResponse>("/api/documents");
  return data.documents;
}

export async function fetchDocument(id: string): Promise<Document> {
  const { data } = await api.get<Document>(`/api/documents/${id}`);
  return data;
}

export async function uploadDocument(file: File): Promise<DocumentUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<DocumentUploadResponse>("/api/documents", formData);
  return data;
}

export async function fetchTimeline(documentId: string): Promise<TimelineResponse> {
  const { data } = await api.get<TimelineResponse>(`/api/documents/${documentId}/timeline`);
  return data;
}

/**
 * Download document file. Backend should respond with the file (e.g. GET /api/documents/:id/download).
 * Returns blob; caller can create object URL and trigger download.
 */
export async function downloadDocument(documentId: string): Promise<Blob> {
  const { data } = await api.get<Blob>(`/api/documents/${documentId}/download`, {
    responseType: "blob",
  });
  return data;
}
