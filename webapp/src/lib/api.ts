const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || "";

class ApiError extends Error {
  constructor(message: string, public status: number, public data?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

// Response envelope type - all app routes return { data: T }
interface ApiResponse<T> {
  data: T;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const config: RequestInit = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    credentials: "include",
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new ApiError(
      // Try app-route format first, fallback to generic message (Better Auth uses this)
      json?.error?.message || json?.message || `Request failed with status ${response.status}`,
      response.status,
      json?.error || json
    );
  }

  // 1. Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  // 2. JSON responses: parse and unwrap { data }
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    const json: ApiResponse<T> = await response.json();
    return json.data;
  }

  // 3. Non-JSON: return undefined (caller should use api.raw() for these)
  return undefined as T;
}

// Raw request for non-JSON endpoints (uploads, downloads, streams)
async function rawRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const url = `${API_BASE_URL}${endpoint}`;
  const config: RequestInit = {
    ...options,
    headers: {
      ...options.headers,
    },
    credentials: "include",
  };
  return fetch(url, config);
}

export const api = {
  get: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: "GET" }),

  post: <T>(endpoint: string, data?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),

  put: <T>(endpoint: string, data?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),

  patch: <T>(endpoint: string, data?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { ...options, method: "DELETE" }),

  // Escape hatch for non-JSON endpoints
  raw: rawRequest,
};

// Sample endpoint types (extend as needed)
export interface SampleResponse {
  message: string;
  timestamp: string;
}

// Sample API functions
export const sampleApi = {
  getSample: () => api.get<SampleResponse>("/api/sample"),
};

export { ApiError };

// ---- Memo types ----

export interface AreaWork {
  status: "Complete" | "Partial" | "Skipped" | "N/A";
  mainWork: string;
  otherWork: string[];
  skipReason: string;
}

export interface MemoResponse {
  id: string;
  date: string;
  dayType: string;
  crewCount: number;
  courseStatus: string;
  overallUpdate: string;
  quickFlags: string[];
  paulFollowUp: string;
  tomorrowCarryover: string;
  dailySetup: AreaWork;
  greens: AreaWork;
  teesApproaches: AreaWork;
  fairwaysRough: AreaWork;
  bunkers: AreaWork;
  irrigation: AreaWork;
  shopEquipment: AreaWork;
  projectsAdmin: AreaWork;
  paulNote: string;
  createdAt: string;
  updatedAt: string;
  pdfGeneratedAt: string | null;
}

export const memosApi = {
  list: () => api.get<MemoResponse[]>("/api/memos"),
  get: (id: string) => api.get<MemoResponse>(`/api/memos/${id}`),
  create: (data: unknown) => api.post<MemoResponse>("/api/memos", data),
  update: (id: string, data: unknown) => api.put<MemoResponse>(`/api/memos/${id}`, data),
  delete: (id: string) => api.delete<void>(`/api/memos/${id}`),
  storePdf: (id: string, pdfBase64: string) =>
    api.post<{ pdfGeneratedAt: string }>(`/api/memos/${id}/pdf`, { pdfBase64 }),
  getPdfUrl: (id: string) => `${import.meta.env.VITE_BACKEND_URL || ""}/api/memos/${id}/pdf`,
};

export interface CommentResponse {
  id: string;
  memoId: string;
  author: string;
  area: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface InboxMemoResponse {
  id: string;
  date: string;
  dayType: string;
  courseStatus: string;
  overallUpdate: string;
  unreadCount: number;
}

export interface MemoSnapshotResponse {
  id: string;
  date: string;
  dayType: string;
  courseStatus: string;
  overallUpdate: string;
}

export const commentsApi = {
  getForMemo: (memoId: string) =>
    api.get<CommentResponse[]>(`/api/memos/${memoId}/comments`),
  markAllRead: (memoId: string) =>
    api.patch<{ ok: boolean }>(`/api/memos/${memoId}/comments/read-all`),
  getInbox: () => api.get<InboxMemoResponse[]>("/api/memos/inbox"),
  // Public endpoints — no auth needed
  getSnapshot: (memoId: string) =>
    api.get<MemoSnapshotResponse>(`/api/public/memo/${memoId}`),
  submitComment: (memoId: string, data: { author: string; area: string; body: string }) =>
    api.post<CommentResponse>(`/api/public/comment/${memoId}`, data),
};
