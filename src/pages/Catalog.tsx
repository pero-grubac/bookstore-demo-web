import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, MAX_PAGE } from "../api/endpoints";
import type { AuthorRead, BookRead, CategoryRead } from "../api/schema";
import { BookCard } from "../components/BookCard";
import { Icon } from "../components/Icon";
import { Button, Empty, ErrorNotice, Loading } from "../components/ui";
import { plural } from "../lib/format";
import { useApi, usePagedApi } from "../lib/useApi";

const PAGE_SIZE = 24;
const SHELF_SIZE = 12;

function numberParam(value: string | null): number | null {
  const n = Number(value);
  return value && Number.isInteger(n) && n > 0 ? n : null;
}

export function Catalog() {
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const categoryId = numberParam(params.get("category"));
  const authorId = numberParam(params.get("author"));
  const filtered = Boolean(search || categoryId || authorId);

  const lookups = useApi(() => Promise.all([api.categories(), api.authors()]), "lookups");
  const [categories, authors] = lookups.data ?? [[], []];

  const update = (changes: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next, { replace: key(changes) === "q" });
  };

  return (
    <section className="page catalog">
      <div className="hero">
        <div>
          <h1>
            Find your next <em>classic</em>
          </h1>
          <p className="lede">Public-domain books, from London to Niš.</p>
        </div>
        <SearchBar
          search={search}
          authorId={authorId}
          authors={authors}
          onSearch={(q) => update({ q })}
          onAuthor={(id) => update({ author: id })}
        />
      </div>

      <nav className="pills" aria-label="Categories">
        <Link className="pill" to="/" aria-current={!filtered ? "page" : undefined}>
          All shelves
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            className="pill"
            to={`/?category=${category.id}`}
            aria-current={categoryId === category.id && !search && !authorId ? "page" : undefined}
          >
            {category.name}
          </Link>
        ))}
      </nav>

      <ErrorNotice error={lookups.error} onRetry={lookups.reload} />
      {filtered ? (
        <Results
          search={search}
          category={categories.find((c) => c.id === categoryId)}
          categoryId={categoryId}
          author={authors.find((a) => a.id === authorId)}
          authorId={authorId}
          onClear={() => setParams(new URLSearchParams())}
        />
      ) : (
        <Shelves categories={categories} ready={!lookups.loading} />
      )}
    </section>
  );
}

function key(changes: Record<string, unknown>): string {
  return Object.keys(changes).join(",");
}

function SearchBar({
  search,
  authorId,
  authors,
  onSearch,
  onAuthor,
}: {
  search: string;
  authorId: number | null;
  authors: AuthorRead[];
  onSearch: (value: string) => void;
  onAuthor: (id: number | null) => void;
}) {
  const [text, setText] = useState(search);
  const [synced, setSynced] = useState(search);
  if (search !== synced) {
    // The URL changed (back button, a link): show its search.
    setSynced(search);
    setText(search);
  }

  // Search as the visitor types, a moment after they stop.
  useEffect(() => {
    if (text.trim() === search) return;
    const timer = setTimeout(() => onSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text, search, onSearch]);

  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
    >
      <Icon name="search" />
      <label className="visually-hidden" htmlFor="search-input">
        Search titles
      </label>
      <input
        id="search-input"
        type="search"
        placeholder="Search titles"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <label className="visually-hidden" htmlFor="author-select">
        Author
      </label>
      <select
        id="author-select"
        value={authorId ?? ""}
        onChange={(event) => onAuthor(event.target.value ? Number(event.target.value) : null)}
      >
        <option value="">Any author</option>
        {authors.map((author) => (
          <option key={author.id} value={author.id}>
            {author.name}
          </option>
        ))}
      </select>
    </form>
  );
}

/** The home view: one shelf per category, from one request for the whole catalog. */
function Shelves({ categories, ready }: { categories: CategoryRead[]; ready: boolean }) {
  const books = useApi((signal) => api.books({ limit: MAX_PAGE }, signal), "all-books");
  if (books.loading || !ready) return <Loading label="Fetching the shelves" />;
  if (books.error) return <ErrorNotice error={books.error} onRetry={books.reload} />;
  const all = books.data ?? [];
  if (all.length === 0) return <Empty title="The shelves are empty" />;
  const shelves = categories
    .map((category) => ({
      category,
      books: all.filter((book) => book.categories.some((c) => c.id === category.id)),
    }))
    .filter((shelf) => shelf.books.length > 0);
  return (
    <>
      {shelves.map(({ category, books: onShelf }) => (
        <section className="shelf" key={category.id} aria-labelledby={`shelf-${category.id}`}>
          <div className="shelf-head">
            <h2 id={`shelf-${category.id}`}>
              {category.name}
              <small>{plural(onShelf.length, "book")}</small>
            </h2>
            {onShelf.length > SHELF_SIZE && (
              <Link to={`/?category=${category.id}`} aria-label={`See all ${category.name}`}>
                See all
                <Icon name="arrow" size={16} />
              </Link>
            )}
          </div>
          <div className="shelf-row">
            {onShelf.slice(0, SHELF_SIZE).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** Search and filter results, straight from the API's filters, a page at a time. */
function Results({
  search,
  category,
  categoryId,
  author,
  authorId,
  onClear,
}: {
  search: string;
  category?: CategoryRead;
  categoryId: number | null;
  author?: AuthorRead;
  authorId: number | null;
  onClear: () => void;
}) {
  const filters = { search, category_id: categoryId, author_id: authorId };
  const results = usePagedApi(
    (skip, limit, signal) => api.books({ ...filters, skip, limit }, signal),
    JSON.stringify(filters),
    PAGE_SIZE,
  );
  const books: BookRead[] = results.items;
  const more = results.more;

  const parts = [category?.name, author && `by ${author.name}`, search && `“${search}”`].filter(
    Boolean,
  );

  return (
    <section className="results" aria-labelledby="results-title" aria-busy={results.loading}>
      <div className="shelf-head">
        <h2 id="results-title">
          {parts.join(" · ") || "Results"}
          {!results.loading && !results.error && (
            <small>
              {plural(books.length, "book")}
              {more ? "+" : ""}
            </small>
          )}
        </h2>
        <button type="button" className="link-button" onClick={onClear}>
          Clear filters
        </button>
      </div>
      <ErrorNotice error={results.error} onRetry={results.reload} />
      {results.loading && books.length === 0 ? (
        <Loading label="Searching" />
      ) : books.length === 0 && !results.error ? (
        <Empty title="No books match">
          <p>Try a shorter search, or another category or author.</p>
        </Empty>
      ) : (
        <div className="book-grid">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
      {more && (
        <div className="load-more">
          <Button busy={results.loading} onClick={results.loadMore}>
            {results.loading ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </section>
  );
}
