export type ApiErrorPayload = {
  error?: { code?: string; message?: string; details?: unknown };
};

export class ApiRequestError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseError(response: Response) {
  let payload: ApiErrorPayload = {};
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    payload = {};
  }
  return new ApiRequestError(
    response.status,
    payload.error?.code ?? "UNKNOWN",
    payload.error?.message ?? `Request failed with status ${response.status}`,
    payload.error?.details,
  );
}

/**
 * Typed fetch wrapper for the versioned REST API.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path.startsWith("/") ? path : `/api/v1/${path}`, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    credentials: "include",
  });

  if (!response.ok) {
    throw await parseError(response);
  }

  if (response.status === 204) {
    return null as T;
  }

  const payload = (await response.json()) as { data?: T; meta?: unknown };
  return (payload.data ?? payload) as T;
}

export function apiUrl(path: string, params?: Record<string, string | number | undefined | null>) {
  const url = new URL(path.startsWith("/") ? path : `/api/v1/${path}`, window.location.origin);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}
