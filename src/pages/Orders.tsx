import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../api/endpoints";
import type { OrderRead, OrderStatus } from "../api/schema";
import { Button, Empty, ErrorNotice, Loading, StatusBadge } from "../components/ui";
import { formatDateTime, formatPrice, plural } from "../lib/format";
import { useAction, usePagedApi } from "../lib/useApi";

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "cancelled"];
const PAGE_SIZE = 20;

/** The moves the API allows (orders/service.py, ALLOWED_TRANSITIONS). */
const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};

const ACTION_LABEL: Record<OrderStatus, string> = {
  pending: "Back to pending",
  paid: "Mark as paid",
  shipped: "Mark as shipped",
  cancelled: "Cancel order",
};

function isStatus(value: string | null): value is OrderStatus {
  return STATUSES.includes(value as OrderStatus);
}

export function Orders({ admin = false }: { admin?: boolean }) {
  const [params, setParams] = useSearchParams();
  const raw = params.get("status");
  const status = isStatus(raw) ? raw : null;
  const orders = usePagedApi(
    (skip, limit) => api.orders({ skip, limit, status }),
    `orders:${status}`,
    PAGE_SIZE,
  );

  const replace = (order: OrderRead) =>
    orders.setItems((items) =>
      // A changed order leaves a list filtered by its old status.
      items.flatMap((o) =>
        o.id !== order.id ? [o] : status && order.status !== status ? [] : [order],
      ),
    );

  return (
    <section className="page orders-page" aria-labelledby="orders-title">
      <div className="page-head">
        <h1 id="orders-title">{admin ? "Orders" : "My orders"}</h1>
        <p className="muted">
          {admin
            ? "Every customer's orders, newest first. Move them from pending to paid to shipped, or cancel them; cancelling returns the books to stock."
            : "Newest first. You can cancel an order while it is pending; the books go back to stock."}
        </p>
      </div>
      <nav className="tabs" aria-label="Filter by status">
        <Link to="?" aria-current={!status ? "page" : undefined}>
          All
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} to={`?status=${s}`} aria-current={status === s ? "page" : undefined}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Link>
        ))}
      </nav>
      <ErrorNotice error={orders.error} onRetry={orders.reload} />
      {orders.loading && orders.items.length === 0 ? (
        <Loading label="Loading orders" />
      ) : orders.items.length === 0 && !orders.error ? (
        <Empty title={status ? `No ${status} orders` : "No orders yet"}>
          {!admin && !status && (
            <p>
              <Link to="/">Find a book</Link> and place your first order.
            </p>
          )}
          {status && (
            <p>
              <button type="button" className="link-button" onClick={() => setParams({})}>
                Show all orders
              </button>
            </p>
          )}
        </Empty>
      ) : (
        <ul className="order-list">
          {orders.items.map((order) => (
            <OrderCard key={order.id} order={order} admin={admin} onChange={replace} />
          ))}
        </ul>
      )}
      {orders.more && (
        <div className="load-more">
          <Button busy={orders.loading} onClick={orders.loadMore}>
            {orders.loading ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </section>
  );
}

function OrderCard({
  order,
  admin,
  onChange,
}: {
  order: OrderRead;
  admin: boolean;
  onChange: (order: OrderRead) => void;
}) {
  const { busy, error, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const copies = order.items.reduce((sum, item) => sum + item.quantity, 0);

  const act = async (next: OrderStatus) => {
    setConfirming(false);
    // Admins set any allowed status; customers can only cancel their own.
    const updated = await run(() =>
      admin ? api.setOrderStatus(order.id, next) : api.cancelOrder(order.id),
    );
    if (updated) onChange(updated);
  };

  const moves = admin ? NEXT_STATUS[order.status] : ["cancelled" as const];
  return (
    <li className="order-card panel">
      <div className="order-head">
        <h2>Order #{order.id}</h2>
        <StatusBadge status={order.status} />
        <span className="muted">{formatDateTime(order.created_at)}</span>
        {admin && (
          <span className="order-customer">
            {order.customer.full_name} <span className="muted">· {order.customer.email}</span>
          </span>
        )}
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
      <div className="order-foot">
        <span className="order-total">
          {plural(copies, "copy", "copies")} · <b>{formatPrice(order.total)}</b>
        </span>
        <div className="order-actions">
          {confirming ? (
            <>
              <span className="confirm-text">Cancel order #{order.id}?</span>
              <Button variant="danger" busy={busy} onClick={() => void act("cancelled")}>
                Yes, cancel it
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : moves.length === 0 ? (
            <span className="muted small">No further changes: the order is {order.status}.</span>
          ) : (
            moves.map((next) =>
              next === "cancelled" ? (
                <Button
                  key={next}
                  variant="ghost"
                  busy={busy}
                  disabledReason={
                    !admin && order.status !== "pending"
                      ? order.status === "cancelled"
                        ? "This order is already cancelled."
                        : "Only pending orders can be cancelled."
                      : null
                  }
                  onClick={() => setConfirming(true)}
                >
                  Cancel order
                </Button>
              ) : (
                <Button key={next} variant="primary" busy={busy} onClick={() => void act(next)}>
                  {ACTION_LABEL[next]}
                </Button>
              ),
            )
          )}
        </div>
      </div>
      <ErrorNotice error={error} />
    </li>
  );
}
