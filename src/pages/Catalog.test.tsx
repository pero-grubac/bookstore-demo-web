import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { book, customer, json, mockApi, renderApp, signInAs } from "../test/helpers";

const CATEGORIES = [
  { id: 4, name: "Drama & Comedy", demo_created: false },
  { id: 7, name: "Serbian Literature", demo_created: false },
  { id: 9, name: "Poetry", demo_created: false },
];
const AUTHORS = [
  { id: 11, name: "Branislav Nušić", bio: null, created_at: "", demo_created: false },
];

describe("catalog", () => {
  it("shows a shelf per category that has books", async () => {
    signInAs(customer());
    mockApi({
      "GET /categories": () => json(CATEGORIES),
      "GET /authors": () => json(AUTHORS),
      "GET /books": () => json([book()]),
    });
    renderApp("/");
    expect(await screen.findByRole("heading", { name: /Serbian Literature/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Drama & Comedy/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Poetry/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Gospođa ministarka/ })[0]).toHaveAttribute(
      "href",
      "/books/26",
    );
    expect(screen.getAllByText("€8.99")[0]).toBeInTheDocument();
  });

  it("searches and filters with the API", async () => {
    signInAs(customer());
    const { calls } = mockApi({
      "GET /categories": () => json(CATEGORIES),
      "GET /authors": () => json(AUTHORS),
      "GET /books": () => json([book()]),
    });
    renderApp("/?category=7");
    expect(await screen.findByRole("heading", { name: /Serbian Literature/ })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Author"), "11");
    await userEvent.type(screen.getByLabelText("Search titles"), "minist{Enter}");
    await screen.findByRole("heading", { name: /“minist”/ });
    const last = calls.filter((c) => c.path === "/books").at(-1)!;
    expect(Object.fromEntries(last.query)).toEqual({
      search: "minist",
      category_id: "7",
      author_id: "11",
      skip: "0",
      limit: "24",
    });
  });
});
