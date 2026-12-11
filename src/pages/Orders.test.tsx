import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { adminUser, customer, json, mockApi, order, renderApp, signInAs } from "../test/helpers";

const card = (id: number) =>
  screen.getByRole("heading", { name: new RegExp(`Order #${id}`) }).closest("li")!;

describe("My orders", () => {
  it("cancels a pending order after a confirmation", async () => {
    signInAs(customer());
    const { calls } = mockApi({
      "GET /orders": () => json([order({ id: 13 }), order({ id: 9, status: "paid" })]),
      "POST /orders/{id}/cancel": () => json(order({ id: 13, status: "cancelled" })),
    });
    renderApp("/orders");
    await screen.findByRole("heading", { name: /Order #13/ });

    // A paid order can't be cancelled by its customer; the button says why.
    const paidCancel = within(card(9)).getByRole("button", { name: "Cancel order" });
    expect(paidCancel).toHaveAttribute("aria-disabled", "true");
    expect(paidCancel).toHaveAccessibleDescription("Only pending orders can be cancelled.");
    await userEvent.click(paidCancel);
    expect(calls.some((c) => c.path === "/orders/9/cancel")).toBe(false);

    await userEvent.click(within(card(13)).getByRole("button", { name: "Cancel order" }));
    await userEvent.click(within(card(13)).getByRole("button", { name: "Yes, cancel it" }));
    expect(await within(card(13)).findByText("Cancelled")).toBeInTheDocument();
    expect(calls.some((c) => c.method === "POST" && c.path === "/orders/13/cancel")).toBe(true);
  });

  it("filters by status with the API's filter", async () => {
    signInAs(customer());
    const { calls } = mockApi({ "GET /orders": () => json([]) });
    renderApp("/orders?status=shipped");
    expect(await screen.findByRole("heading", { name: "No shipped orders" })).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/orders")!.query.get("status")).toBe("shipped");
  });
});

describe("Orders (admin)", () => {
  it("offers only the moves the API allows, and applies one", async () => {
    signInAs(adminUser());
    const { calls } = mockApi({
      "GET /orders": () =>
        json([
          order({ id: 13 }),
          order({ id: 9, status: "paid" }),
          order({ id: 5, status: "shipped" }),
        ]),
      "PATCH /orders/{id}/status": (call) =>
        json(order({ id: 13, status: (call.body as { status: "paid" }).status })),
    });
    renderApp("/admin/orders");
    await screen.findByRole("heading", { name: /Order #13/ });
    expect(within(card(13)).getByText(/a\*\*\*@example\.com/)).toBeInTheDocument();
    expect(within(card(9)).getByRole("button", { name: "Mark as shipped" })).toBeInTheDocument();
    expect(within(card(5)).queryByRole("button")).not.toBeInTheDocument();

    await userEvent.click(within(card(13)).getByRole("button", { name: "Mark as paid" }));
    expect(await within(card(13)).findByText("Paid")).toBeInTheDocument();
    expect(calls.find((c) => c.method === "PATCH")).toMatchObject({
      path: "/orders/13/status",
      body: { status: "paid" },
    });
  });
});
