import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { book, customer, json, mockApi, order, renderApp, signInAs } from "../test/helpers";

function catalogMocks(extra = {}) {
  return mockApi({
    "GET /books/{id}": (call) => json(book({ id: Number(call.path.split("/").pop()) })),
    "GET /authors/{id}": () => json({ id: 11, name: "Branislav Nušić", bio: "Comedies." }),
    "GET /books": () => json([]),
    ...extra,
  });
}

describe("cart and checkout", () => {
  it("adds up to 3 copies of a book, and says why not more", async () => {
    signInAs(customer());
    catalogMocks();
    renderApp("/books/26");
    const more = await screen.findByRole("button", { name: "One more" });
    await userEvent.click(more);
    await userEvent.click(more);
    expect(screen.getByLabelText("Quantity", { selector: "output" })).toHaveTextContent("3");
    expect(more).toHaveAttribute("aria-disabled", "true");
    expect(more).toHaveAccessibleDescription("Demo limit: up to 3 copies of a book per order.");
    await userEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(await screen.findByText(/Added to your cart/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Cart/ })).toHaveTextContent("Cart 3books");
    // The cart is full for this book now.
    expect(screen.getByRole("button", { name: "Add to cart" })).toHaveAccessibleDescription(
      "Demo limit: up to 3 copies of a book per order.",
    );
  });

  it("allows 5 different books per order", async () => {
    signInAs(customer());
    const lines = [1, 2, 3, 4, 5].map((id) => ({
      bookId: id,
      title: `Book ${id}`,
      authorId: 1,
      authorName: "Author",
      price: "10.00",
      quantity: 1,
    }));
    sessionStorage.setItem("bookstore.cart", JSON.stringify(lines));
    catalogMocks();
    renderApp("/books/26");
    expect(await screen.findByRole("button", { name: "Add to cart" })).toHaveAccessibleDescription(
      "Demo limit: up to 5 different books per order.",
    );
  });

  it("places the order and waits for the worker's e-mail", async () => {
    signInAs(customer());
    sessionStorage.setItem(
      "bookstore.cart",
      JSON.stringify([
        {
          bookId: 26,
          title: "Gospođa ministarka",
          authorId: 11,
          authorName: "Branislav Nušić",
          price: "8.99",
          quantity: 2,
        },
      ]),
    );
    const { calls } = catalogMocks({
      "POST /orders": () => json(order({ id: 13 }), 201),
      "GET /emails": () =>
        json([
          {
            id: 40,
            order_id: 13,
            recipient: "demo.customer1@example.com",
            subject: "Order #13 confirmed",
            body: "Hi",
            html_body: null,
            sent_at: "2026-12-11T09:30:02Z",
          },
        ]),
    });
    renderApp("/cart");
    expect(await screen.findAllByText("€17.98")).toHaveLength(2); // the line and the total
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(
      await screen.findByRole("heading", { name: "Thank you! Order #13 is in." }),
    ).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST" && c.path === "/orders")!.body).toEqual({
      items: [{ book_id: 26, quantity: 2 }],
    });
    const watch = screen.getByRole("heading", { name: "Confirmation e-mail" }).parentElement!;
    expect(
      await within(watch).findByRole(
        "link",
        { name: "Open “Order #13 confirmed”" },
        { timeout: 3000 },
      ),
    ).toHaveAttribute("href", "/emails/40");
    expect(JSON.parse(sessionStorage.getItem("bookstore.cart")!)).toEqual([]);
  });

  it("shows a demo limit the server enforces", async () => {
    signInAs(customer());
    sessionStorage.setItem(
      "bookstore.cart",
      JSON.stringify([
        { bookId: 1, title: "B", authorId: 1, authorName: "A", price: "5.00", quantity: 1 },
      ]),
    );
    catalogMocks({
      "POST /orders": () =>
        json(
          {
            detail:
              "Demo limit reached: at most 15 open (pending or paid) orders per account. The demo resets every few hours.",
            code: "demo_limit",
          },
          403,
        ),
    });
    renderApp("/cart");
    await userEvent.click(await screen.findByRole("button", { name: "Place order" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Demo limit reached: at most 15 open (pending or paid) orders per account.",
    );
  });
});
