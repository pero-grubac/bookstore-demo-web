import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../../api/endpoints";
import type { AuthorRead, BookCreate, BookRead, CategoryRead } from "../../api/schema";
import { useMe } from "../../auth/AuthContext";
import { BookCover } from "../../components/BookCover";
import { Icon } from "../../components/Icon";
import { Button, Empty, ErrorNotice, Field, Loading } from "../../components/ui";
import { DEMO_LIMITS } from "../../config";
import { useAction, useApi } from "../../lib/useApi";

type Draft = {
  title: string;
  isbn: string;
  author_id: string;
  category_ids: number[];
  price: string;
  stock: string;
  published_year: string;
  description: string;
};

const EMPTY: Draft = {
  title: "",
  isbn: "",
  author_id: "",
  category_ids: [],
  price: "",
  stock: "50",
  published_year: "",
  description: "",
};

function draftOf(book: BookRead): Draft {
  return {
    title: book.title,
    isbn: book.isbn,
    author_id: String(book.author.id),
    category_ids: book.categories.map((c) => c.id),
    price: book.price,
    stock: String(book.stock),
    published_year: book.published_year === null ? "" : String(book.published_year),
    description: book.description ?? "",
  };
}

function payloadOf(draft: Draft): BookCreate {
  return {
    title: draft.title.trim(),
    isbn: draft.isbn.trim(),
    author_id: Number(draft.author_id),
    category_ids: draft.category_ids,
    price: draft.price.trim(),
    stock: Number(draft.stock),
    published_year: draft.published_year.trim() ? Number(draft.published_year) : null,
    description: draft.description.trim() || null,
  };
}

export function BookForm() {
  const { id } = useParams();
  const bookId = id ? Number(id) : null;
  const data = useApi(
    () =>
      Promise.all([
        bookId ? api.book(bookId) : Promise.resolve(null),
        api.authors(),
        api.categories(),
      ]),
    `book-form:${bookId}`,
  );
  if (data.loading && !data.data) return <Loading label="Loading the form" />;
  if (data.error?.kind === "not_found") {
    return (
      <section className="page">
        <Empty title="No such book">
          <p>
            <Link to="/admin/books">Back to the books</Link>
          </p>
        </Empty>
      </section>
    );
  }
  if (data.error || !data.data) {
    return (
      <section className="page">
        <ErrorNotice error={data.error} onRetry={data.reload} />
      </section>
    );
  }
  const [book, authors, categories] = data.data;
  return <BookEditor key={bookId ?? "new"} book={book} authors={authors} categories={categories} />;
}

function BookEditor({
  book,
  authors,
  categories,
}: {
  book: BookRead | null;
  authors: AuthorRead[];
  categories: CategoryRead[];
}) {
  const me = useMe();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(book ? draftOf(book) : EMPTY);
  const { busy, error, run } = useAction();
  const fieldErrors = error?.fieldErrors ?? {};
  const limits = DEMO_LIMITS;
  const set = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const payload = payloadOf(draft);
    const saved = await run(() =>
      book ? api.updateBook(book.id, payload) : api.createBook(payload),
    );
    if (saved) navigate(`/books/${saved.id}`, { replace: !book });
  };

  const author = authors.find((a) => String(a.id) === draft.author_id);
  const otherErrors = Object.keys(fieldErrors).filter(
    (key) =>
      ![
        "title",
        "isbn",
        "author_id",
        "category_ids",
        "price",
        "stock",
        "published_year",
        "description",
      ].includes(key),
  );

  return (
    <section className="page admin-page" aria-labelledby="form-title">
      <Link className="back-link" to="/admin/books">
        <Icon name="back" size={18} /> Books
      </Link>
      <div className="page-head">
        <h1 id="form-title">{book ? `Edit “${book.title}”` : "New book"}</h1>
        {!book && (
          <p className="muted">
            New books are marked as demo data and disappear at the next reset. Up to 30 new books
            between resets, shared by every visitor.
          </p>
        )}
      </div>

      <div className="form-layout">
        <form className="panel form" onSubmit={onSubmit} noValidate>
          <Field
            label="Title"
            error={fieldErrors.title}
            count={{ used: draft.title.length, max: limits.text.bookTitle }}
          >
            {(props) => (
              <input
                {...props}
                required
                value={draft.title}
                onChange={(e) => set({ title: e.target.value })}
              />
            )}
          </Field>

          <div className="field-row">
            <Field label="Author" error={fieldErrors.author_id}>
              {(props) => (
                <select
                  {...props}
                  required
                  value={draft.author_id}
                  onChange={(e) => set({ author_id: e.target.value })}
                >
                  <option value="">Choose an author</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="ISBN" hint="10 or 13 digits, no dashes." error={fieldErrors.isbn}>
              {(props) => (
                <input
                  {...props}
                  required
                  inputMode="numeric"
                  value={draft.isbn}
                  onChange={(e) => set({ isbn: e.target.value })}
                />
              )}
            </Field>
          </div>

          <div className="field-row field-row-3">
            <Field
              label="Price (€)"
              hint={
                me.is_demo
                  ? `€${limits.price.min}–${limits.price.max} for demo accounts.`
                  : "More than 0."
              }
              error={fieldErrors.price}
            >
              {(props) => (
                <input
                  {...props}
                  required
                  inputMode="decimal"
                  value={draft.price}
                  onChange={(e) => set({ price: e.target.value })}
                />
              )}
            </Field>
            <Field
              label="Stock"
              hint={
                me.is_demo
                  ? `${limits.stock.min}–${limits.stock.max} for demo accounts.`
                  : "0 or more."
              }
              error={fieldErrors.stock}
            >
              {(props) => (
                <input
                  {...props}
                  required
                  type="number"
                  min={me.is_demo ? limits.stock.min : 0}
                  max={me.is_demo ? limits.stock.max : undefined}
                  value={draft.stock}
                  onChange={(e) => set({ stock: e.target.value })}
                />
              )}
            </Field>
            <Field
              label="First published"
              hint="Year, optional."
              error={fieldErrors.published_year}
            >
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min={0}
                  max={2100}
                  value={draft.published_year}
                  onChange={(e) => set({ published_year: e.target.value })}
                />
              )}
            </Field>
          </div>

          <fieldset className="field">
            <legend>Categories</legend>
            <div className="check-pills">
              {categories.map((c) => {
                const checked = draft.category_ids.includes(c.id);
                return (
                  <label key={c.id} className="check-pill">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        set({
                          category_ids: checked
                            ? draft.category_ids.filter((x) => x !== c.id)
                            : [...draft.category_ids, c.id],
                        })
                      }
                    />
                    <span>{c.name}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.category_ids && <p className="field-error">{fieldErrors.category_ids}</p>}
          </fieldset>

          <Field
            label="Description"
            hint="Plain text: no links, e-mail addresses, phone numbers or HTML."
            error={fieldErrors.description}
            count={{ used: draft.description.length, max: limits.text.bookDescription }}
          >
            {(props) => (
              <textarea
                {...props}
                rows={5}
                value={draft.description}
                onChange={(e) => set({ description: e.target.value })}
              />
            )}
          </Field>

          {error && (error.kind !== "validation" || otherErrors.length > 0) && (
            <ErrorNotice error={error} />
          )}
          {error?.kind === "validation" && otherErrors.length === 0 && (
            <p className="field-error" role="alert">
              {error.message}
            </p>
          )}
          <div className="form-actions">
            <Button type="submit" variant="primary" busy={busy}>
              {busy ? "Saving…" : book ? "Save changes" : "Create book"}
            </Button>
            <Link className="btn btn-ghost" to="/admin/books">
              Cancel
            </Link>
          </div>
        </form>

        <aside className="form-preview" aria-label="Cover preview">
          <BookCover
            title={draft.title || "Untitled"}
            authorName={author?.name ?? "Author"}
            authorId={author?.id ?? 0}
            size="large"
          />
          <p className="muted small">The cover is drawn from the title and the author.</p>
        </aside>
      </div>
    </section>
  );
}
