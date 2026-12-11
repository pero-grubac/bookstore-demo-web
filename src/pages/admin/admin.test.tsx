import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { adminUser, book, json, mockApi, renderApp, signInAs } from "../../test/helpers";

const AUTHORS = [
  { id: 11, name: "Branislav Nušić", bio: null, created_at: "", demo_created: false },
];
const CATEGORIES = [{ id: 4, name: "Drama & Comedy", demo_created: false }];

const row = (title: string) =>
  screen.getByRole("link", { name: title }).closest("tr") as HTMLElement;

describe("admin books", () => {
  it("lets a demo admin delete only demo-created books", async () => {
    signInAs(adminUser());
    const { calls } = mockApi({
      "GET /authors": () => json(AUTHORS),
      "GET /categories": () => json(CATEGORIES),
      "GET /books": () =>
        json([
          book({ id: 1, title: "Seeded" }),
          book({ id: 40, title: "Mine", demo_created: true }),
        ]),
      "DELETE /books/{id}": () => json(null, 204),
    });
    renderApp("/admin/books");
    await screen.findByRole("link", { name: "Seeded" });

    const seededDelete = within(row("Seeded")).getByRole("button", { name: "Delete Seeded" });
    expect(seededDelete).toHaveAttribute("aria-disabled", "true");
    expect(seededDelete).toHaveAccessibleDescription(
      "Not available in the demo: only books created in the demo can be deleted.",
    );

    await userEvent.click(within(row("Mine")).getByRole("button", { name: "Delete Mine" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete “Mine”" }));
    expect(await screen.findByRole("link", { name: "Seeded" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mine" })).not.toBeInTheDocument();
    expect(calls.filter((c) => c.method === "DELETE").map((c) => c.path)).toEqual(["/books/40"]);
  });

  it("lets the owner's own admin account delete any book", async () => {
    signInAs(adminUser({ id: 7, is_demo: false, full_name: "Owner" }));
    mockApi({
      "GET /authors": () => json(AUTHORS),
      "GET /categories": () => json(CATEGORIES),
      "GET /books": () => json([book({ id: 1, title: "Seeded" })]),
    });
    renderApp("/admin/books");
    await screen.findByRole("link", { name: "Seeded" });
    expect(
      within(row("Seeded")).getByRole("button", { name: "Delete Seeded" }),
    ).not.toHaveAttribute("aria-disabled");
    expect(screen.queryByRole("note")).not.toBeInTheDocument(); // no demo banner
  });
});

describe("book form", () => {
  it("puts a 422 next to its field and shows the demo limits", async () => {
    signInAs(adminUser());
    mockApi({
      "GET /authors": () => json(AUTHORS),
      "GET /categories": () => json(CATEGORIES),
      "POST /books": () =>
        json(
          {
            detail: [
              {
                type: "value_error",
                loc: ["body", "title"],
                msg: "Value error, links are not allowed in the demo",
              },
            ],
          },
          422,
        ),
    });
    renderApp("/admin/books/new");
    const title = await screen.findByLabelText("Title");
    expect(screen.getByText("€1–200 for demo accounts.")).toBeInTheDocument();
    expect(screen.getByText("10–500 for demo accounts.")).toBeInTheDocument();

    await userEvent.type(title, "See www.example.com");
    await userEvent.click(screen.getByRole("button", { name: "Create book" }));
    expect(await screen.findByText("Links are not allowed in the demo")).toBeInTheDocument();
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveAccessibleDescription(/Links are not allowed in the demo/);
  });

  it("shows a refused demo action's reason", async () => {
    signInAs(adminUser());
    mockApi({
      "GET /books/{id}": () => json(book()),
      "GET /authors": () => json(AUTHORS),
      "GET /categories": () => json(CATEGORIES),
      "PATCH /books/{id}": () =>
        json(
          {
            detail: "Not available in the demo: stock must stay between 10 and 500.",
            code: "demo_denied",
          },
          403,
        ),
    });
    renderApp("/admin/books/26");
    const stock = await screen.findByLabelText("Stock");
    await userEvent.clear(stock);
    await userEvent.type(stock, "5000");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not available in the demo: stock must stay between 10 and 500.",
    );
  });
});
