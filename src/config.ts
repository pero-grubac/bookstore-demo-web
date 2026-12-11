/** Build-time settings and the demo's public facts. */

/** The API's base URL, from the repository variable API_URL at build time. */
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export const SWAGGER_URL = API_URL ? `${API_URL}/docs` : "";

export const REPOS = {
  api: "https://github.com/pero-grubac/bookstore-demo-api",
  web: "https://github.com/pero-grubac/bookstore-demo-web",
};

/** The demo accounts' password is public by design (shown in the API's docs too). */
export const DEMO_PASSWORD = "bookstore-demo";
export const DEMO_CUSTOMER_COUNT = 5;
export const demoCustomerEmail = (n: number) => `demo.customer${n}@example.com`;
/** Visitors rarely share an account: "Try as a customer" picks one of five at random. */
export function randomCustomerEmail(random: () => number = Math.random): string {
  return demoCustomerEmail(1 + Math.floor(random() * DEMO_CUSTOMER_COUNT));
}
export const DEMO_ADMIN_EMAIL = "demo.admin@example.com";

/**
 * The live demo's limits, as configured in the API (app/core/config.py and the
 * schemas' text rules). The server enforces them; the UI only shows them next
 * to the fields and buttons they apply to.
 */
export const DEMO_LIMITS = {
  quantityPerBook: 3,
  booksPerOrder: 5,
  openOrders: 15,
  stock: { min: 10, max: 500 },
  price: { min: 1, max: 200 },
  text: {
    bookTitle: 120,
    bookDescription: 1000,
    authorName: 80,
    authorBio: 1000,
    categoryName: 40,
    customerName: 60,
  },
};
