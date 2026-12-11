import { useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api/endpoints";
import type { BookRead } from "../api/schema";
import { useMe } from "../auth/AuthContext";
import { useCart } from "../cart/CartContext";
import { BookCard } from "../components/BookCard";
import { BookCover } from "../components/BookCover";
import { Icon } from "../components/Icon";
import { Button, Empty, ErrorNotice, Loading, QuantityStepper } from "../components/ui";
import { DEMO_LIMITS } from "../config";
import { coverTone } from "../lib/covers";
import { formatPrice, initials } from "../lib/format";
import { useApi } from "../lib/useApi";

export function BookDetail() {
  const id = Number(useParams().id);
  const book = useApi(() => api.book(id), `book:${id}`);

  if (book.loading && !book.data) return <Loading label="Opening the book" />;
  if (book.error?.kind === "not_found" || !Number.isInteger(id)) {
    return (
      <section className="page">
        <Empty title="No such book">
          <p>
            It may have been removed. <Link to="/">Back to the catalog</Link>
          </p>
        </Empty>
      </section>
    );
  }
  if (book.error || !book.data) {
    return (
      <section className="page">
        <ErrorNotice error={book.error} onRetry={book.reload} />
      </section>
    );
  }
  return <BookPage book={book.data} />;
}

function BookPage({ book }: { book: BookRead }) {
  const me = useMe();
  const author = useApi(() => api.author(book.author.id), `author:${book.author.id}`);
  const more = useApi(
    (signal) => api.books({ author_id: book.author.id, limit: 13 }, signal),
    `by:${book.author.id}`,
  );
  const others = (more.data ?? []).filter((b) => b.id !== book.id).slice(0, 12);
  const firstCategory = book.categories[0];

  return (
    <article className="page book-page">
      <div
        className="glow"
        aria-hidden="true"
        style={{
          background: `radial-gradient(closest-side, ${coverTone(book.author.id)[1]}, transparent)`,
        }}
      />
      <div className="detail">
        <BookCover
          title={book.title}
          authorName={book.author.name}
          authorId={book.author.id}
          size="large"
        />
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Catalog</Link>
            {firstCategory && (
              <>
                {" "}
                <span aria-hidden="true">›</span>{" "}
                <Link to={`/?category=${firstCategory.id}`}>{firstCategory.name}</Link>
              </>
            )}
          </nav>
          {book.categories.length > 0 && (
            <ul className="tags" aria-label="Categories">
              {book.categories.map((category) => (
                <li key={category.id}>
                  <Link className="tag" to={`/?category=${category.id}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <h1>{book.title}</h1>
          <p className="by">
            by <Link to={`/?author=${book.author.id}`}>{book.author.name}</Link>
          </p>
          <dl className="facts">
            {book.published_year !== null && (
              <div className="fact">
                <dt>First published</dt>
                <dd>{book.published_year}</dd>
              </div>
            )}
            <div className="fact">
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </div>
            <div className="fact">
              <dt>Availability</dt>
              <dd className={book.stock > 0 ? "ok" : "out"}>
                {book.stock > 0 ? `${book.stock} in stock` : "Out of stock"}
              </dd>
            </div>
          </dl>
          {book.description && <p className="desc">{book.description}</p>}
          {me.is_admin ? (
            <div className="buy">
              <span className="big">{formatPrice(book.price)}</span>
              <Link className="btn btn-primary buy-btn" to={`/admin/books/${book.id}`}>
                <Icon name="edit" size={18} />
                Edit this book
              </Link>
            </div>
          ) : (
            <BuyBox book={book} />
          )}
        </div>
      </div>

      {author.data && (
        <section className="author-card" aria-labelledby="about-author">
          <div className="mono" aria-hidden="true">
            {initials(author.data.name)}
          </div>
          <div>
            <h2 id="about-author">About {author.data.name}</h2>
            {author.data.bio ? (
              <p>{author.data.bio}</p>
            ) : (
              <p className="muted">No biography yet.</p>
            )}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="shelf" aria-labelledby="more-by">
          <div className="shelf-head">
            <h2 id="more-by">More by {book.author.name}</h2>
          </div>
          <div className="shelf-row">
            {others.map((other) => (
              <BookCard key={other.id} book={other} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function BuyBox({ book }: { book: BookRead }) {
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const inCart = cart.lines.find((line) => line.bookId === book.id)?.quantity ?? 0;
  const room = DEMO_LIMITS.quantityPerBook - inCart;
  const blocked =
    book.stock === 0
      ? "Out of stock."
      : (cart.addBlockedReason(book.id) ??
        (quantity > room
          ? `Demo limit: up to ${DEMO_LIMITS.quantityPerBook} copies of a book per order (${inCart} in your cart).`
          : null));

  return (
    <div className="buy">
      <span className="big">{formatPrice(book.price)}</span>
      <QuantityStepper
        label="Quantity"
        value={quantity}
        onChange={(value) => {
          setQuantity(value);
          setAdded(false);
        }}
        max={Math.min(DEMO_LIMITS.quantityPerBook, Math.max(1, book.stock))}
        maxReason={`Demo limit: up to ${DEMO_LIMITS.quantityPerBook} copies of a book per order.`}
      />
      <Button
        variant="primary"
        className="buy-btn"
        disabledReason={blocked}
        onClick={() => {
          cart.add(book, quantity);
          setAdded(true);
          setQuantity(1);
        }}
      >
        Add to cart
      </Button>
      <p className="limit">
        Demo limits: up to {DEMO_LIMITS.quantityPerBook} copies of a book,{" "}
        {DEMO_LIMITS.booksPerOrder} different books per order.
      </p>
      <p className="added" role="status">
        {added && (
          <>
            <Icon name="check" size={18} /> Added to your cart. <Link to="/cart">View cart</Link>
          </>
        )}
      </p>
    </div>
  );
}
