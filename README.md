# Legal Document Timeline — Frontend

Production-ready Next.js 14 frontend for the Legal Document Timeline Extraction System. Users sign in with Supabase, upload PDFs, and view extracted timelines in a clean, responsive UI with dark mode.

---

## Project overview

- **Purpose**: Let users authenticate, upload legal (or any) PDF documents, and view a chronological timeline of extracted events (dates, descriptions, involved parties, significance).
- **Stack**: Next.js 14 (App Router), TypeScript (strict), Tailwind CSS, shadcn/ui-style components, Zustand, Supabase Auth, Axios, react-dropzone, next-themes.
- **Backend**: Expects a FastAPI backend that accepts JWT (Supabase), provides document upload/list/status and timeline endpoints. See [API contract](#api-contract) below.

---

## Architecture

- **App Router**: All routes under `app/` (layout, page, login, signup, dashboard, documents/[id]). Root layout wraps the tree with `ThemeProvider` (next-themes) and `AuthProvider` (syncs Supabase session to Zustand).
- **Auth**: Supabase Auth in the browser; JWT is stored by Supabase in localStorage. We never store the raw JWT in Zustand—only a minimal user shape for “is logged in?”. The API client (`lib/api.ts`) reads the token via `getSessionToken()` and sends `Authorization: Bearer <token>` on every request. The backend validates the JWT and owns user records (e.g. in MongoDB).
- **Protected routes**: Dashboard and document detail pages check `useAuthStore` (user + isInitialized). If not initialized, we show a loading spinner; if initialized and no user, we redirect to `/login`. No middleware—protection is in the page/layout so we can show loading state without flashing wrong content.
- **Data flow**: Dashboard fetches document list on mount (GET /api/documents). Upload uses POST /api/documents with FormData; on success we navigate to the document detail page. Detail page uses `useDocumentPolling` to poll GET /api/documents/:id every 3s until status is `completed` or `failed`; then fetches GET /api/documents/:id/timeline once and renders the Timeline component.

---

## Frontend → Backend communication

1. **Auth**: User signs in/signs up via Supabase (frontend). Supabase returns a JWT; we store nothing extra—Supabase keeps the session. Every API call attaches `Authorization: Bearer <access_token>` (token from `getSessionToken()`).
2. **Documents**  
   - `GET /api/documents` → list of documents for the current user.  
   - `POST /api/documents` → body: `multipart/form-data` with `file` (PDF). Returns document id and status.  
   - `GET /api/documents/:id` → single document status (pending | processing | completed | failed).  
3. **Timeline**  
   - `GET /api/documents/:id/timeline` → returns `{ document_id, events[] }` when processing is completed (404 while still processing).

All document/timeline endpoints require a valid Supabase JWT; backend validates it and scopes data to the authenticated user.

---

## Auth flow (detailed)

1. User opens app → root page redirects to `/login` or `/dashboard` based on auth state.
2. `AuthProvider` runs `supabase.auth.getSession()` on mount and pushes `user` (or null) into Zustand; it also subscribes to `onAuthStateChange` so login/logout elsewhere update the store.
3. Login/signup pages call `supabase.auth.signInWithPassword` / `signUp`; on success we set the user in the store and redirect to `/dashboard`.
4. Protected pages read `useAuthStore(s => s.user)` and `isInitialized`; if not initialized we show a spinner; if initialized and no user we redirect to `/login`.
5. Logout: call `supabase.auth.signOut()`, clear Zustand session, redirect to `/login`.
6. If the backend returns 401, the API client dispatches a custom `auth-required` event; `AuthProvider` listens and clears session + redirects to login. So expired/invalid tokens result in re-auth.

---

## Folder structure

```
frontend/
├── app/
│   ├── layout.tsx          # Root layout: ThemeProvider + AuthProvider
│   ├── page.tsx            # Redirect to /dashboard or /login
│   ├── globals.css         # Tailwind + CSS variables (light/dark)
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   ├── dashboard/page.tsx  # Document list + upload
│   └── documents/[id]/page.tsx  # Document status + timeline
├── components/
│   ├── ui/                 # Button, Card, Input, Label, DropdownMenu (shadcn-style)
│   ├── ThemeProvider.tsx   # next-themes wrapper
│   ├── ThemeToggle.tsx     # Dark/light toggle
│   ├── AuthProvider.tsx    # Supabase ↔ Zustand sync, auth-required handler
│   ├── UploadDropzone.tsx  # react-dropzone, PDF only, calls POST /documents
│   ├── DocumentCard.tsx    # One document row (filename, status, link)
│   ├── Timeline.tsx        # Vertical list of events
│   └── TimelineItem.tsx   # Single event: date, title, expandable details
├── lib/
│   ├── api.ts              # Axios instance + interceptors, fetchDocuments, uploadDocument, etc.
│   ├── supabase.ts         # Supabase client, getSessionToken()
│   └── utils.ts            # cn() for class names
├── store/
│   └── useAuthStore.ts     # Zustand: user, isInitialized, setSession, clearSession
├── hooks/
│   └── useDocumentPolling.ts  # Poll GET /documents/:id every 3s until completed/failed
├── types/
│   ├── document.ts         # Document, DocumentStatus, API response types
│   ├── timeline.ts         # TimelineEvent, TimelineResponse
│   └── index.ts            # Re-exports
├── styles/                 # See styles/README.md; globals in app/globals.css
├── .env.local.example
├── package.json
└── README.md
```

---

## Environment variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend base URL (e.g. `http://localhost:8000`), no trailing slash. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key (used for auth in the browser). |

Copy `.env.local.example` to `.env.local` and fill in your Supabase and API values.

---

## Design decisions

- **Zustand for auth**: Single store for “who is logged in” and “have we checked?”. Avoids prop drilling and keeps auth logic in one place. JWT lives only in Supabase’s session; we don’t duplicate it in Zustand.
- **Polling instead of WebSockets**: Spec asks for simple polling. `useDocumentPolling` stops when status is `completed` or `failed` to limit requests and re-renders.
- **Component separation**: Document list vs. DocumentCard (presentation); Timeline vs. TimelineItem (one event); UploadDropzone (UI + upload) vs. dashboard (list fetch, navigation). Easier to test and reuse.
- **shadcn-style UI**: Radix primitives + Tailwind + CVA for variants. No full shadcn install required; we only use the components we need (Button, Card, Input, Label, DropdownMenu) and theme via CSS variables in `globals.css`.
- **Dark mode**: next-themes with `class` strategy; `.dark` in `globals.css` flips CSS variables so all components follow the theme.

---

## Trade-offs

- **No React Query**: List and timeline are fetched with plain async/useEffect. For this app’s scope, polling and one-off fetches are sufficient. React Query could be added later for caching and refetch-on-focus.
- **Protection in pages**: Route protection is in each protected page (or a shared layout) rather than in middleware, so we can show a loading state while checking auth and avoid a flash of login/dashboard.
- **Axios**: Chosen for interceptors (attach token, handle 401). A small `fetch` wrapper would work too.

---

## How to extend

- **Real-time updates**: Replace or complement polling with WebSockets or SSE from the backend; subscribe in the document detail page and update document + timeline when processing finishes.
- **Caching**: Introduce React Query or SWR for document list and timeline so revisiting a document doesn’t refetch unnecessarily.
- **Middleware auth**: Move “redirect if unauthenticated” into Next.js middleware for a single place to protect routes; keep loading state in layout if needed.
- **More shadcn components**: Add Dialog, Toast, Skeleton from shadcn (or copy the same pattern) for modals, notifications, and loading skeletons.

---

## Running the app

1. Install dependencies: `npm install`
2. Configure `.env.local` (see [Environment variables](#environment-variables)).
3. Start the backend (e.g. `uvicorn` on port 8000).
4. Run the frontend: `npm run dev` (default port 3000).
5. Open `http://localhost:3000`; sign up or sign in, then upload a PDF and open the document to see status and timeline when processing completes.

---

## API contract (summary)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/documents` | List documents (auth required). |
| POST | `/api/documents` | Upload PDF (form-data `file`; auth required). |
| GET | `/api/documents/:id` | Document status (auth required). |
| GET | `/api/documents/:id/timeline` | Timeline events (auth required; 404 until completed). |

Authorization: `Bearer <Supabase JWT>` in the `Authorization` header.
