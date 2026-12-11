import { request } from "./client";
import type {
  AuthorCreate,
  AuthorRead,
  AuthorUpdate,
  BookCreate,
  BookRead,
  BookUpdate,
  CategoryCreate,
  CategoryRead,
  CategoryUpdate,
  CustomerRead,
  CustomerUpdate,
  OrderItemCreate,
  OrderRead,
  OrderStatus,
  SentEmailRead,
  Token,
} from "./schema";

/** The API caps every list at 100 items per request. */
export const MAX_PAGE = 100;

export type Page = { skip?: number; limit?: number };
export type BookFilters = Page & {
  search?: string;
  category_id?: number | null;
  author_id?: number | null;
};

export const api = {
  login: (email: string, password: string) =>
    request<Token>("POST /auth/login", { form: { username: email, password } }),

  me: () => request<CustomerRead>("GET /customers/me"),
  updateMe: (data: CustomerUpdate) => request<CustomerRead>("PATCH /customers/me", { json: data }),

  books: (filters: BookFilters = {}, signal?: AbortSignal) =>
    request<BookRead[]>("GET /books", { query: filters, signal }),
  book: (id: number) => request<BookRead>("GET /books/{book_id}", { path: { book_id: id } }),
  createBook: (data: BookCreate) => request<BookRead>("POST /books", { json: data }),
  updateBook: (id: number, data: BookUpdate) =>
    request<BookRead>("PATCH /books/{book_id}", { path: { book_id: id }, json: data }),
  deleteBook: (id: number) => request<void>("DELETE /books/{book_id}", { path: { book_id: id } }),

  authors: (page: Page = { limit: MAX_PAGE }) =>
    request<AuthorRead[]>("GET /authors", { query: page }),
  author: (id: number) =>
    request<AuthorRead>("GET /authors/{author_id}", { path: { author_id: id } }),
  createAuthor: (data: AuthorCreate) => request<AuthorRead>("POST /authors", { json: data }),
  updateAuthor: (id: number, data: AuthorUpdate) =>
    request<AuthorRead>("PATCH /authors/{author_id}", { path: { author_id: id }, json: data }),
  deleteAuthor: (id: number) =>
    request<void>("DELETE /authors/{author_id}", { path: { author_id: id } }),

  categories: (page: Page = { limit: MAX_PAGE }) =>
    request<CategoryRead[]>("GET /categories", { query: page }),
  createCategory: (data: CategoryCreate) =>
    request<CategoryRead>("POST /categories", { json: data }),
  updateCategory: (id: number, data: CategoryUpdate) =>
    request<CategoryRead>("PATCH /categories/{category_id}", {
      path: { category_id: id },
      json: data,
    }),
  deleteCategory: (id: number) =>
    request<void>("DELETE /categories/{category_id}", { path: { category_id: id } }),

  customers: (page: Page = {}) => request<CustomerRead[]>("GET /customers", { query: page }),

  orders: (filters: Page & { status?: OrderStatus | null } = {}) =>
    request<OrderRead[]>("GET /orders", { query: filters }),
  placeOrder: (items: OrderItemCreate[]) => request<OrderRead>("POST /orders", { json: { items } }),
  cancelOrder: (id: number) =>
    request<OrderRead>("POST /orders/{order_id}/cancel", { path: { order_id: id } }),
  setOrderStatus: (id: number, status: OrderStatus) =>
    request<OrderRead>("PATCH /orders/{order_id}/status", {
      path: { order_id: id },
      json: { status },
    }),

  emails: (page: Page = {}) => request<SentEmailRead[]>("GET /emails", { query: page }),
  email: (id: number) =>
    request<SentEmailRead>("GET /emails/{email_id}", { path: { email_id: id } }),
};
