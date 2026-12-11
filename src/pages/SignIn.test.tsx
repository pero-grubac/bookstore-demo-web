import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { randomCustomerEmail } from "../config";
import { adminUser, customer, json, mockApi, renderApp, signInAs } from "../test/helpers";

const token = () => json({ access_token: "t", token_type: "bearer", expires_in: 3600 });

describe("sign-in", () => {
  it("picks one of the five demo customers at random", () => {
    expect(randomCustomerEmail(() => 0)).toBe("demo.customer1@example.com");
    expect(randomCustomerEmail(() => 0.999)).toBe("demo.customer5@example.com");
  });

  it("shows the demo credentials, and no registration", async () => {
    mockApi({});
    renderApp("/signin");
    expect(await screen.findByText("bookstore-demo")).toBeInTheDocument();
    expect(screen.getByText("demo.admin@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Swagger UI" })).toHaveAttribute(
      "href",
      "http://api.test/docs",
    );
    expect(screen.queryByText(/register|sign up/i)).not.toBeInTheDocument();
  });

  it("'Try as a customer' signs in with a demo customer and opens the catalog", async () => {
    const { calls } = mockApi({
      "POST /auth/login": token,
      "GET /customers/me": () => json(customer()),
      "GET /categories": () => json([]),
      "GET /authors": () => json([]),
      "GET /books": () => json([]),
    });
    renderApp("/signin");
    await userEvent.click(await screen.findByRole("button", { name: "Try as a customer" }));
    expect(await screen.findByRole("heading", { name: /Find your next/ })).toBeInTheDocument();
    const login = calls.find((c) => c.path === "/auth/login")!;
    expect(login.body).toMatchObject({ password: "bookstore-demo" });
    expect(String((login.body as { username: string }).username)).toMatch(
      /^demo\.customer[1-5]@example\.com$/,
    );
    expect(screen.getByRole("note")).toHaveTextContent(
      "Demo account: changes reset every few hours. Some actions are disabled.",
    );
  });

  it("'Try as an admin' opens the order desk", async () => {
    mockApi({
      "POST /auth/login": token,
      "GET /customers/me": () => json(adminUser()),
      "GET /orders": () => json([]),
    });
    renderApp("/signin");
    await userEvent.click(await screen.findByRole("button", { name: "Try as an admin" }));
    expect(await screen.findByRole("heading", { name: "Orders" })).toBeInTheDocument();
  });

  it("shows why a sign-in failed", async () => {
    mockApi({ "POST /auth/login": () => json({ detail: "Incorrect email or password" }, 401) });
    renderApp("/signin");
    await userEvent.type(await screen.findByLabelText("E-mail"), "someone@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password");
  });

  it("sends a signed-out visitor to sign in", async () => {
    mockApi({});
    renderApp("/orders");
    expect(await screen.findByRole("button", { name: "Try as a customer" })).toBeInTheDocument();
  });

  it("returns to the page that asked for sign-in", async () => {
    mockApi({
      "POST /auth/login": token,
      "GET /customers/me": () => json(customer()),
      "GET /orders": () => json([]),
    });
    renderApp("/orders");
    await userEvent.click(await screen.findByRole("button", { name: "Try as a customer" }));
    expect(await screen.findByRole("heading", { name: "My orders" })).toBeInTheDocument();
  });

  it("opens the role's home instead of a page that role can't use", async () => {
    mockApi({
      "POST /auth/login": token,
      "GET /customers/me": () => json(customer()),
      "GET /categories": () => json([]),
      "GET /authors": () => json([]),
      "GET /books": () => json([]),
    });
    renderApp("/admin/orders");
    await userEvent.click(await screen.findByRole("button", { name: "Try as a customer" }));
    expect(await screen.findByRole("heading", { name: /Find your next/ })).toBeInTheDocument();
  });

  it("forgets the page after signing out, so the next sign-in starts at home", async () => {
    signInAs(customer());
    mockApi({
      "GET /orders": () => json([]),
      "POST /auth/login": token,
      "GET /customers/me": () => json(customer()),
      "GET /categories": () => json([]),
      "GET /authors": () => json([]),
      "GET /books": () => json([]),
    });
    renderApp("/orders");
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(await screen.findByRole("button", { name: "Try as a customer" }));
    expect(await screen.findByRole("heading", { name: /Find your next/ })).toBeInTheDocument();
  });
});
