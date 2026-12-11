import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/endpoints";
import type { BookRead } from "../../api/schema";
import { useMe } from "../../auth/AuthContext";
import { BookCover } from "../../components/BookCover";
import { Icon } from "../../components/Icon";
import { Button, DemoTag, Empty, ErrorNotice, Loading } from "../../components/ui";
import { formatPrice } from "../../lib/format";
import { useAction, useApi, usePagedApi } from "../../lib/useApi";
import { useDebounced } from "../../lib/useDebounced";

const PAGE_SIZE = 25;

export function AdminBooks() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [authorId, setAuthorId] = useState<number | null>(null);
  const lookups = useApi(() => Promise.all([api.categories(), api.authors()]), "lookups");
  const [categories, authors] = lookups.data ?? [[], []];
  const query = useDebounced(search.trim());
  const filters = { search: query, category_id: categoryId, author_id: authorId };
  const books = usePagedApi(
    (skip, limit, signal) => api.books({ ...filters, skip, limit }, signal),
    JSON.stringify(filters),
    PAGE_SIZE,
  );

  return (
    <section className="page admin-page" aria-labelledby="books-title">
      <div className="page-head page-head-row">
        <div>
          <h1 id="books-title">Books</h1>
          <p className="muted">
            Edit any book; the reset restores the originals. Only books created in the demo can be
            deleted.
          </p>
        </div>
        <Link className="btn btn-primary" to="/admin/books/new">
          <Icon name="plus" size={18} />
          New book
        </Link>
      </div>

      <div className="filters" role="search">
        <label>
          <span>Title</span>
          <input
            type="search"
            value={search}
            maxLength={100}
            placeholder="Search titles"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          <span>Category</span>
          <select
            value={categoryId ?? ""}
            onChange={(event) => setCategoryId(Number(event.target.value) || null)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Author</span>
          <select
            value={authorId ?? ""}
            onChange={(event) => setAuthorId(Number(event.target.value) || null)}
          >
            <option value="">All authors</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ErrorNotice error={books.error ?? lookups.error} onRetry={books.reload} />
      {books.loading && books.items.length === 0 ? (
        <Loading label="Loading books" />
      ) : books.items.length === 0 && !books.error ? (
        <Empty title="No books match" />
      ) : (
        <table className="table">
          <caption className="visually-hidden">Books</caption>
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Author</th>
              <th scope="col">Categories</th>
              <th scope="col" className="num">
                Price
              </th>
              <th scope="col" className="num">
                Stock
              </th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {books.items.map((book) => (
              <BookRow
                key={book.id}
                book={book}
                onDeleted={() => books.setItems((items) => items.filter((b) => b.id !== book.id))}
              />
            ))}
          </tbody>
        </table>
      )}
      {books.more && (
        <div className="load-more">
          <Button busy={books.loading} onClick={books.loadMore}>
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}

function BookRow({ book, onDeleted }: { book: BookRead; onDeleted: () => void }) {
  const me = useMe();
  const { busy, error, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const deleteReason =
    me.is_demo && !book.demo_created
      ? "Not available in the demo: only books created in the demo can be deleted."
      : null;

  const remove = async () => {
    setConfirming(false);
    const done = await run(async () => {
      await api.deleteBook(book.id);
      return true;
    });
    if (done) onDeleted();
  };

  return (
    <>
      <tr>
        <td data-label="Title">
          <span className="cell-book">
            <BookCover
              title={book.title}
              authorName={book.author.name}
              authorId={book.author.id}
              size="thumb"
            />
            <span>
              <Link to={`/admin/books/${book.id}`}>{book.title}</Link>
              {book.demo_created && <DemoTag />}
            </span>
          </span>
        </td>
        <td data-label="Author">{book.author.name}</td>
        <td data-label="Categories">{book.categories.map((c) => c.name).join(", ") || "—"}</td>
        <td data-label="Price" className="num">
          {formatPrice(book.price)}
        </td>
        <td data-label="Stock" className="num">
          {book.stock}
        </td>
        <td className="row-actions">
          {confirming ? (
            <>
              <Button variant="danger" busy={busy} onClick={() => void remove()}>
                Delete “{book.title}”
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep
              </Button>
            </>
          ) : (
            <>
              <Link
                className="btn btn-ghost"
                to={`/admin/books/${book.id}`}
                aria-label={`Edit ${book.title}`}
              >
                Edit
              </Link>
              <Button
                variant="ghost"
                aria-label={`Delete ${book.title}`}
                disabledReason={deleteReason}
                busy={busy}
                onClick={() => setConfirming(true)}
              >
                Delete
              </Button>
            </>
          )}
        </td>
      </tr>
      {error && (
        <tr className="row-error">
          <td colSpan={6}>
            <ErrorNotice error={error} />
          </td>
        </tr>
      )}
    </>
  );
}
