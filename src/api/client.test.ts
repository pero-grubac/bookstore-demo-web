import { describe, expect, it, vi } from "vitest";
import specText from "../../openapi/openapi.json?raw";
import { json, mockApi } from "../test/helpers";
import { ApiError, configureClient, fieldErrorsOf, request } from "./client";
import { api } from "./endpoints";
import { operations } from "./schema";

describe("request", () => {
  it("fills path parameters, drops empty query values and sends the token", async () => {
    const { calls, fetchMock } = mockApi({ "GET /books": () => json([]) });
    configureClient({ token: () => "abc" });
    await api.books({ search: "", category_id: 7, author_id: null, limit: 24 });
    expect(calls[0]!.query.toString()).toBe("category_id=7&limit=24");
    const headers = fetchMock.mock.calls[0]![1]!.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer abc");
    configureClient({ token: () => null });
  });

  it("signs in with a form body, as OAuth2's password flow expects", async () => {
    const { calls } = mockApi({
      "POST /auth/login": () => json({ access_token: "t", token_type: "bearer", expires_in: 3600 }),
    });
    await api.login("demo.customer1@example.com", "bookstore-demo");
    expect(calls[0]!.body).toEqual({
      username: "demo.customer1@example.com",
      password: "bookstore-demo",
    });
  });

  it("keeps the server's reason for a refused demo action", async () => {
    mockApi({
      "DELETE /books/{id}": () =>
        json(
          {
            detail: "Not available in the demo: demo accounts can only delete books they created.",
            code: "demo_denied",
          },
          403,
        ),
    });
    const error = await api.deleteBook(3).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "forbidden",
      code: "demo_denied",
      message: "Not available in the demo: demo accounts can only delete books they created.",
    });
  });

  it("maps a 422 to the fields it names", async () => {
    mockApi({
      "POST /authors": () =>
        json(
          {
            detail: [
              {
                type: "value_error",
                loc: ["body", "name"],
                msg: "Value error, links are not allowed in the demo",
                input: "x",
              },
            ],
          },
          422,
        ),
    });
    const error = (await api.createAuthor({ name: "x" }).catch((e: unknown) => e)) as ApiError;
    expect(error.kind).toBe("validation");
    expect(error.fieldErrors).toEqual({ name: "Links are not allowed in the demo" });
  });

  it("reports an unreachable API (asleep, or the host answering 502)", async () => {
    const onUnreachable = vi.fn();
    configureClient({ onUnreachable });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api.me()).rejects.toMatchObject({ kind: "unreachable", status: 0 });
    mockApi({ "GET /customers/me": () => new Response("Bad gateway", { status: 502 }) });
    await expect(api.me()).rejects.toMatchObject({ kind: "unreachable", status: 502 });
    expect(onUnreachable).toHaveBeenCalledTimes(2);
    configureClient({ onUnreachable: () => {} });
  });

  it("calls onUnauthorized for a 401 on a signed-in request only", async () => {
    const onUnauthorized = vi.fn();
    configureClient({ onUnauthorized, token: () => "expired" });
    mockApi({ "GET /orders": () => json({ detail: "Invalid or expired token" }, 401) });
    await expect(api.orders()).rejects.toMatchObject({ kind: "unauthorized" });
    expect(onUnauthorized).toHaveBeenCalledOnce();

    configureClient({ token: () => null });
    mockApi({ "POST /auth/login": () => json({ detail: "Incorrect email or password" }, 401) });
    await expect(api.login("a@example.com", "wrong")).rejects.toMatchObject({
      message: "Incorrect email or password",
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
    configureClient({ onUnauthorized: () => {} });
  });

  it("refuses a missing path parameter", async () => {
    await expect(request("GET /books/{book_id}")).rejects.toThrow("Missing path parameter");
  });
});

describe("fieldErrorsOf", () => {
  it("keeps the first message per field", () => {
    expect(
      fieldErrorsOf([
        { loc: ["body", "title"], msg: "first", type: "x" },
        { loc: ["body", "title"], msg: "second", type: "x" },
        { loc: ["body"], msg: "whole body", type: "x" },
      ]),
    ).toEqual({ title: "First", form: "Whole body" });
  });
});

describe("the API schema", () => {
  it("lists every operation the client calls", () => {
    // Each call site names an operation from schema.ts (checked by the type
    // checker); this guards the generated list against the snapshot itself.
    const spec = JSON.parse(specText) as {
      paths: Record<string, Record<string, unknown>>;
    };
    const fromSpec = Object.entries(spec.paths).flatMap(([path, item]) =>
      Object.keys(item).map((method) => `${method.toUpperCase()} ${path}`),
    );
    expect([...operations].sort()).toEqual(fromSpec.sort());
  });
});
