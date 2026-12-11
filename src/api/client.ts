import { API_URL } from "../config";
import type { Operation, ValidationError } from "./schema";

export type ErrorKind =
  | "unreachable" // no answer, or the host answered 502/503/504 (asleep or waking)
  | "unauthorized" // 401: no token, or it expired
  | "forbidden" // 403: a demo rule, a demo limit, or admins only
  | "not_found"
  | "conflict" // 409: e.g. not enough stock, or the order is no longer pending
  | "validation" // 422: fieldErrors says which field
  | "rate_limited" // 429
  | "too_large" // 413
  | "other";

/** An API call that failed, with the server's reason in `message`. */
export class ApiError extends Error {
  readonly status: number;
  readonly kind: ErrorKind;
  /** The API's machine-readable reason, e.g. "demo_denied" or "demo_limit". */
  readonly code?: string;
  /** For 422: field name → the server's message for it. */
  readonly fieldErrors: Record<string, string>;

  constructor(
    status: number,
    message: string,
    options: { code?: string; fieldErrors?: Record<string, string> } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kindOf(status);
    this.code = options.code;
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

function kindOf(status: number): ErrorKind {
  if (status === 0 || status === 502 || status === 503 || status === 504) return "unreachable";
  const kinds: Record<number, ErrorKind> = {
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    409: "conflict",
    413: "too_large",
    422: "validation",
    429: "rate_limited",
  };
  return kinds[status] ?? "other";
}

export const UNREACHABLE_MESSAGE =
  "Can't reach the server right now. It may be waking up; try again in a moment.";

/** "Value error, at most 120 characters in the demo" → "At most 120 characters in the demo". */
function cleanMessage(message: string): string {
  const text = message.replace(/^Value error, /, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Turn FastAPI's 422 body into one message per field (the first one wins). */
export function fieldErrorsOf(detail: ValidationError[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const item of detail) {
    const loc = item.loc.filter((part) => part !== "body");
    const field = String(loc[0] ?? "form");
    errors[field] ??= cleanMessage(item.msg);
  }
  return errors;
}

async function errorFrom(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON (e.g. a proxy's error page).
  }
  const detail = (body as { detail?: unknown } | null)?.detail;
  const code = (body as { code?: string } | null)?.code;
  if (response.status === 422 && Array.isArray(detail)) {
    return new ApiError(422, "Please check the highlighted fields.", {
      fieldErrors: fieldErrorsOf(detail as ValidationError[]),
    });
  }
  if (kindOf(response.status) === "unreachable") {
    return new ApiError(response.status, UNREACHABLE_MESSAGE);
  }
  const message = typeof detail === "string" ? detail : `The server answered ${response.status}.`;
  return new ApiError(response.status, message, { code });
}

// The auth layer plugs in here, so the client stays free of React.
type Hooks = {
  token: () => string | null;
  onUnauthorized: () => void;
  onUnreachable: () => void;
};
const hooks: Hooks = { token: () => null, onUnauthorized: () => {}, onUnreachable: () => {} };

export function configureClient(next: Partial<Hooks>): void {
  Object.assign(hooks, next);
}

/** A request may wait this long: a sleeping host holds it while it wakes. */
export const REQUEST_TIMEOUT_MS = 45_000;

type Params = {
  path?: Record<string, string | number>;
  query?: Record<string, string | number | null | undefined>;
  json?: unknown;
  form?: Record<string, string>;
  signal?: AbortSignal;
};

/**
 * Call one operation of the API. `operation` must be one of the operations in
 * the API's OpenAPI schema (see schema.ts), so a typo fails the type check.
 */
export async function request<T>(operation: Operation, params: Params = {}): Promise<T> {
  const [method, template] = operation.split(" ") as [string, string];
  const path = template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params.path?.[name];
    if (value === undefined) throw new Error(`Missing path parameter ${name} for ${operation}`);
    return encodeURIComponent(String(value));
  });
  const url = new URL(API_URL + path);
  for (const [key, value] of Object.entries(params.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = hooks.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (params.form) {
    body = new URLSearchParams(params.form);
  } else if (params.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(params.json);
  }

  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const signal = params.signal ? AbortSignal.any([params.signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body, signal });
  } catch (error) {
    if (params.signal?.aborted) throw error; // the caller cancelled it
    hooks.onUnreachable();
    throw new ApiError(0, UNREACHABLE_MESSAGE);
  }

  if (!response.ok) {
    const error = await errorFrom(response);
    if (error.kind === "unreachable") hooks.onUnreachable();
    if (error.kind === "unauthorized" && token) hooks.onUnauthorized();
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
