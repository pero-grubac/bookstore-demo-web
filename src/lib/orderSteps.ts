/** What happens when a customer places an order (orders/service.py and orders/tasks.py). */
export const LANES = [
  { id: "browser", label: "Browser", sub: "this page" },
  { id: "api", label: "API", sub: "FastAPI" },
  { id: "db", label: "PostgreSQL", sub: "orders, stock" },
  { id: "redis", label: "Redis", sub: "task queue" },
  { id: "worker", label: "Worker", sub: "Celery" },
] as const;

export type Lane = (typeof LANES)[number]["id"];

/** The steps, in order; the same text is the diagram's accessible description. */
export const ORDER_STEPS: { from: Lane; to: Lane; label: string; reply?: boolean }[] = [
  { from: "browser", to: "api", label: "POST /orders (Bearer token)" },
  { from: "api", to: "db", label: "lock the books' rows (SELECT … FOR UPDATE)" },
  { from: "api", to: "db", label: "check and reserve stock, save the order, COMMIT" },
  { from: "api", to: "redis", label: "queue send_order_confirmation(order id)" },
  { from: "api", to: "browser", label: "201 Created: the order, pending", reply: true },
  { from: "redis", to: "worker", label: "deliver the task" },
  { from: "worker", to: "db", label: "read the order, record the e-mail (sent_emails)" },
  { from: "browser", to: "api", label: "GET /emails: the confirmation is there" },
];
