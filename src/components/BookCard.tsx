import { Link } from "react-router";
import type { BookRead } from "../api/schema";
import { formatPrice } from "../lib/format";
import { BookCover } from "./BookCover";

export function BookCard({ book }: { book: BookRead }) {
  return (
    <Link className="book" to={`/books/${book.id}`}>
      <BookCover title={book.title} authorName={book.author.name} authorId={book.author.id} />
      <span className="book-meta">
        <b className="book-title">{book.title}</b>
        <span className="book-author">{book.author.name}</span>
        <span className="book-price">
          {formatPrice(book.price)}
          {book.stock === 0 && <span className="book-out"> · Out of stock</span>}
        </span>
      </span>
    </Link>
  );
}
