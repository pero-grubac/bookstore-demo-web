import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api/endpoints";
import type { OrderRead, SentEmailRead } from "../api/schema";
import { QUANTITY_LIMIT_REASON, useCart } from "../cart/CartContext";
import { BookCover } from "../components/BookCover";
import { Icon } from "../components/Icon";
import { Button, Empty, ErrorNotice, QuantityStepper, StatusBadge } from "../components/ui";
import { DEMO_LIMITS } from "../config";
import { formatDateTime, formatPrice, plural } from "../lib/format";
import { useAction } from "../lib/useApi";

export function Cart() {
  const cart = useCart();
  const { busy, error, run } = useAction();
  const [placed, setPlaced] = useState<OrderRead | null>(null);

  if (placed) return <OrderPlaced order={placed} />;

  const placeOrder = async () => {
    const order = await run(() =>
      api.placeOrder(cart.lines.map((line) => ({ book_id: line.bookId, quantity: line.quantity }))),
    );
    if (order) {
      cart.clear();
      setPlaced(order);
    }
  };

  return (
    <section className="page cart-page" aria-labelledby="cart-title">
      <h1 id="cart-title">Your cart</h1>
      {cart.lines.length === 0 ? (
        <Empty title="Your cart is empty">
          <p>
            <Link to="/">Browse the shelves</Link> and add a book or two.
          </p>
        </Empty>
      ) : (
        <div className="cart-layout">
          <ul className="cart-lines">
            {cart.lines.map((line) => (
              <li key={line.bookId} className="cart-line">
                <BookCover
                  title={line.title}
                  authorName={line.authorName}
                  authorId={line.authorId}
                  size="thumb"
                />
                <div className="cart-line-text">
                  <Link to={`/books/${line.bookId}`} className="cart-line-title">
                    {line.title}
                  </Link>
                  <span className="muted">{line.authorName}</span>
                  <span>{formatPrice(line.price)} each</span>
                </div>
                <QuantityStepper
                  label={`Quantity of ${line.title}`}
                  value={line.quantity}
                  onChange={(value) => cart.setQuantity(line.bookId, value)}
                  max={DEMO_LIMITS.quantityPerBook}
                  maxReason={QUANTITY_LIMIT_REASON}
                />
                <b className="cart-line-total">{formatPrice(Number(line.price) * line.quantity)}</b>
                <Button
                  variant="ghost"
                  className="icon-btn"
                  aria-label={`Remove ${line.title}`}
                  onClick={() => cart.remove(line.bookId)}
                >
                  <Icon name="trash" size={18} />
                </Button>
              </li>
            ))}
          </ul>

          <aside className="panel summary" aria-labelledby="summary-title">
            <h2 id="summary-title">Order summary</h2>
            <dl>
              <div>
                <dt>Books</dt>
                <dd>{plural(cart.count, "copy", "copies")}</dd>
              </div>
              <div className="summary-total">
                <dt>Total</dt>
                <dd>{formatPrice(cart.total)}</dd>
              </div>
            </dl>
            <p className="muted small">
              Prices and stock are checked again when you place the order. No payment: this is a
              demo.
            </p>
            <ErrorNotice error={error} />
            <Button
              variant="primary"
              className="wide"
              busy={busy}
              onClick={() => void placeOrder()}
            >
              {busy ? "Placing your order…" : "Place order"}
            </Button>
            <ul className="limits">
              <li>
                {cart.lines.length} of {DEMO_LIMITS.booksPerOrder} different books
              </li>
              <li>Up to {DEMO_LIMITS.quantityPerBook} copies of each</li>
              <li>Up to {DEMO_LIMITS.openOrders} open orders per account</li>
            </ul>
          </aside>
        </div>
      )}
    </section>
  );
}

/** The new order, and its confirmation e-mail as the worker sends it. */
function OrderPlaced({ order }: { order: OrderRead }) {
  return (
    <section className="page placed" aria-labelledby="placed-title">
      <p className="eyebrow">
        <Icon name="check" size={18} /> Order placed
      </p>
      <h1 id="placed-title">Thank you! Order #{order.id} is in.</h1>
      <div className="placed-grid">
        <div className="panel">
          <div className="order-head">
            <StatusBadge status={order.status} />
            <span className="muted">{formatDateTime(order.created_at)}</span>
          </div>
          <ul className="order-items">
            {order.items.map((item) => (
              <li key={item.book.id}>
                <span>
                  {item.quantity} × <Link to={`/books/${item.book.id}`}>{item.book.title}</Link>
                </span>
                <span>{formatPrice(Number(item.unit_price) * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="order-total">
            <span>Total</span>
            <b>{formatPrice(order.total)}</b>
          </p>
          <p>
            <Link to="/orders">See all your orders</Link>
          </p>
        </div>
        <EmailWatch orderId={order.id} />
      </div>
    </section>
  );
}

const POLL_MS = 2_000;
const POLL_FOR_MS = 60_000;

/** Polls the inbox until the order's confirmation e-mail appears. */
export function EmailWatch({ orderId }: { orderId: number }) {
  const [email, setEmail] = useState<SentEmailRead | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const poll = async () => {
      try {
        const emails = await api.emails({ limit: 10 });
        const found = emails.find((e) => e.order_id === orderId);
        if (stopped) return;
        if (found) {
          setEmail(found);
          return;
        }
      } catch {
        // Try again on the next round.
      }
      if (stopped) return;
      if (Date.now() - started > POLL_FOR_MS) setGaveUp(true);
      else timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS / 2);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  return (
    <div className="panel email-watch" aria-live="polite">
      <h2>Confirmation e-mail</h2>
      {email ? (
        <>
          <p className="watch-state watch-done">
            <Icon name="mail" /> Sent by the worker at {formatDateTime(email.sent_at)}
          </p>
          <p>
            <Link className="btn btn-secondary" to={`/emails/${email.id}`}>
              Open “{email.subject}”
            </Link>
          </p>
        </>
      ) : gaveUp ? (
        <p className="watch-state">
          It hasn&rsquo;t arrived yet. The worker may be busy;{" "}
          <Link to="/emails">check your e-mails</Link> in a minute.
        </p>
      ) : (
        <p className="watch-state">
          <span className="spinner" aria-hidden="true" /> Waiting for the worker&hellip;
        </p>
      )}
      <p className="muted small">
        The API saved the order and reserved the stock in one database transaction, then queued the
        e-mail. A Celery worker sends it a moment later; in this demo it is recorded instead of
        mailed. <Link to="/how-it-works">How it works</Link>
      </p>
    </div>
  );
}
