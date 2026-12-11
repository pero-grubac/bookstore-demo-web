import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import type { BookRead, CustomerRead, OrderRead } from "../api/schema";
import { App } from "../App";
import type { Session } from "../auth/AuthContext";

export const API = "http://api.test";

export type Call = { method: string; path: string; query: URLSearchParams; body: unknown };
type Handler = (call: Call) => Response | Promise<Response>;

export function json(data: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Replace fetch with a tiny router: `routes["GET /books"] = handler`. Every
 * call is recorded; /health answers 200 unless a route overrides it.
 */
export function mockApi(routes: Record<string, Handler>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = (init?.method ?? "GET").toUpperCase();
    let body: unknown = undefined;
    if (typeof init?.body === "string") body = JSON.parse(init.body);
    else if (init?.body instanceof URLSearchParams) body = Object.fromEntries(init.body);
    const call = { method, path: url.pathname, query: url.searchParams, body };
    calls.push(call);
    const key = `${method} ${url.pathname}`;
    const handler =
      routes[key] ??
      Object.entries(routes).find(([pattern]) => matches(pattern, key))?.[1] ??
      (key === "GET /health" ? () => json({ status: "ok" }) : undefined);
    if (!handler) return json({ detail: `No mock for ${key}` }, 404);
    return handler(call);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}

/** "GET /books/{id}" matches "GET /books/7". */
function matches(pattern: string, key: string): boolean {
  const regex = new RegExp(`^${pattern.replace(/\{\w+\}/g, "[^/]+")}$`);
  return regex.test(key);
}

export function customer(overrides: Partial<CustomerRead> = {}): CustomerRead {
  return {
    id: 1,
    email: "demo.customer1@example.com",
    full_name: "Ana Petrović",
    is_admin: false,
    is_demo: true,
    created_at: "2026-12-11T08:00:00Z",
    ...overrides,
  };
}

export function adminUser(overrides: Partial<CustomerRead> = {}): CustomerRead {
  return customer({
    id: 6,
    email: "demo.admin@example.com",
    full_name: "Demo Admin",
    is_admin: true,
    ...overrides,
  });
}

export function book(overrides: Partial<BookRead> = {}): BookRead {
  return {
    id: 26,
    title: "Gospođa ministarka",
    isbn: "9780000000262",
    description: "A comedy about a minister's wife.",
    price: "8.99",
    stock: 317,
    published_year: 1929,
    author: { id: 11, name: "Branislav Nušić" },
    categories: [
      { id: 4, name: "Drama & Comedy", demo_created: false },
      { id: 7, name: "Serbian Literature", demo_created: false },
    ],
    demo_created: false,
    ...overrides,
  };
}

export function order(overrides: Partial<OrderRead> = {}): OrderRead {
  return {
    id: 13,
    customer_id: 1,
    customer: { id: 1, full_name: "Ana Petrović", email: "a***@example.com" },
    status: "pending",
    total: "17.98",
    created_at: "2026-12-11T09:30:00Z",
    items: [{ book: { id: 26, title: "Gospođa ministarka" }, quantity: 2, unit_price: "8.99" }],
    ...overrides,
  };
}

/** Start signed in, as if the visitor had signed in earlier in this tab. */
export function signInAs(me: CustomerRead): void {
  const session: Session = { token: "test-token", expiresAt: Date.now() + 3_600_000, me };
  sessionStorage.setItem("bookstore.session", JSON.stringify(session));
}

export function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
