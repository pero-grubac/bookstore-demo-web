<div align="center">

# 📚 Bookstore Demo · Web

[![CI](https://github.com/pero-grubac/bookstore-demo-web/actions/workflows/ci.yml/badge.svg)](https://github.com/pero-grubac/bookstore-demo-web/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tests](https://img.shields.io/badge/tests-75_passing-2EA44F?logo=vitest&logoColor=white)
[![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-live-222222?logo=githubpages&logoColor=white)](https://pero-grubac.github.io/bookstore-demo-web/)

**The frontend of the Bookstore live demo: a small online bookshop where you order public-domain classics and watch a background worker send the confirmation e-mail.**

<img src="docs/demo.gif" alt="Bookstore demo: a signed-in customer scrolls the catalog shelves, opens Great Expectations, adds two copies to the cart, places the order, sees the confirmation e-mail arrive from the worker and opens it in the inbox" width="900">

</div>

---

## 🌐 Live demo

| What               | Where                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| 🛒 The bookshop    | **[pero-grubac.github.io/bookstore-demo-web](https://pero-grubac.github.io/bookstore-demo-web/)** |
| 📖 API, Swagger UI | [bookstore-demo-api.onrender.com/docs](https://bookstore-demo-api.onrender.com/docs)              |

| Role        | E-mail                                                      | Password         |
| ----------- | ----------------------------------------------------------- | ---------------- |
| 👤 Customer | `demo.customer1@example.com` … `demo.customer5@example.com` | `bookstore-demo` |
| 🔑 Admin    | `demo.admin@example.com`                                    | `bookstore-demo` |

- **No sign-up.** On the sign-in page, "Try as a customer" signs you in as one of the five demo customers at random, and "Try as an admin" as the demo admin. In Swagger UI, use the same accounts under **Authorize**.
- **The first load can take up to a minute.** The API runs on Render's free plan, which sleeps after 15 minutes without visitors. The page says so while the API wakes up, and offers Retry if it takes longer than two minutes.
- **The data resets every 6 hours.** Orders, edits and new books disappear, and the demo limits start again.
- **Demo accounts can't do everything.** The API refuses some actions and enforces small limits; the page shows the reason next to the button or field.

---

## 📌 Project Overview

**Bookstore Demo · Web** is a React single-page app for [bookstore-demo-api](https://github.com/pero-grubac/bookstore-demo-api), a FastAPI service with PostgreSQL, a Redis cache and a Celery worker. This repository holds only the frontend: a static site on GitHub Pages that calls the API from the browser.

| Part                  | Repository                                                              | Runs on                                                           |
| --------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 🖥️ **Web** (this)     | `bookstore-demo-web`                                                    | GitHub Pages                                                      |
| ⚙️ **API and worker** | [bookstore-demo-api](https://github.com/pero-grubac/bookstore-demo-api) | Render (free plan), PostgreSQL on Neon, Redis on Render Key Value |

Two roles use the site:

- 👤 **Customers** browse the shelves, order a few books, cancel a pending order and read their confirmation e-mails.
- 🔑 **Admins** move orders from pending to paid to shipped, manage books, authors and categories, and see the customers and every e-mail.

No real e-mail leaves the demo: the worker records each message in the API's `sent_emails` table, and the inbox page shows it.

---

## 🎬 Applications

Each recording shows the main flow of one role on the local demo stack, with demo data.

### 👤 Customer

<img src="docs/customer.gif" alt="Customer: signs in with Try as a customer, filters the Serbian Literature shelf, opens Gospođa ministarka, adds it to the cart and places the order, cancels the pending order in My orders, then reads the confirmation e-mail in My e-mails" width="900">

Try as a customer → Serbian Literature shelf → open a book → add to cart → place the order → My orders → cancel the pending order → My e-mails → read the confirmation.

### 🔑 Admin

<img src="docs/admin.gif" alt="Admin: signs in with Try as an admin, marks a pending order as paid and then as shipped using the status tabs, edits Pride and Prejudice where a stock of 5000 is refused with the demo limit and 250 is saved, then opens the customer list with masked e-mail addresses" width="900">

Try as an admin → Pending orders → mark as paid → Paid → mark as shipped → Shipped → Books → edit a book → stock 5000 refused ("Not available in the demo: stock must stay between 10 and 500") → stock 250 saved → Customers, with e-mail addresses masked.

### 📱 Customer on a phone

<img src="docs/phone.gif" alt="Customer on a phone: signs in, scrolls the shelves, opens Pride and Prejudice, adds it to the cart, places the order and opens the confirmation e-mail" width="390">

Try as a customer → scroll the shelves → open a book → add to cart → place the order → open the confirmation e-mail.

---

## ✨ Features

- 📚 **Catalog shelves**, one per category, with a title search that runs as you type and filters by category and author; the search and filters live in the URL, so the back button and links work
- 📖 **Book pages** with the author, first publication, ISBN, stock and price, and covers drawn from the title and author (the API stores no images)
- 🛒 **Cart** kept per browser tab, with the demo limits shown where they apply: up to 3 copies of a book, 5 different books per order, 15 open orders per account
- ✉️ **The e-mail arrives on the page.** After an order is placed, the page asks the API for it every 2 seconds for up to a minute and shows it as soon as the worker has recorded it
- 📬 **Inbox** with the message's HTML in a sandboxed frame: no scripts, forms or navigation
- 📦 **My orders** with status tabs; a pending order can be cancelled, and its books go back to stock
- 🗂️ **Admin order desk**: every customer's orders with their name and masked e-mail, filtered by status; pending → paid → shipped, or cancelled
- 🛠️ **Admin catalog**: books (searchable list, create, edit, delete), authors and categories; a demo admin can delete only books the demo created, marked "Demo-created"
- 👥 **Customers** (read only) and **all e-mails** for admins; a demo admin sees e-mail addresses masked
- ⏰ **Wake screen**: while the API wakes up, the page checks `/health` with backoff (1, 2, 3, 5, 8, then every 10 seconds) and says "Taking longer than usual" after two minutes; if the API is awake, nothing shows
- 🚫 **Refusals explained.** Unavailable actions stay visible and focusable, with the reason as a tooltip; a 403 from the API shows its reason, and a 422 shows next to its field
- 🔐 **Sessions** in `sessionStorage`, sent as a Bearer token; the page signs out when the token expires or on any 401, and after sign-in returns only to a page the account's role can use
- 🧭 **How it works** page with a sequence diagram of placing an order; it needs no API, so it opens while the server wakes up
- 📱 **Responsive** from a 360 px phone to a wide desktop

---

## 🛠️ Tech Stack

| Technology                                         | Usage                                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| React 19 + React Router 8                          | Pages, routes and role guards                                                      |
| TypeScript 6                                       | Strict types, including the API client                                             |
| Vite 8                                             | Dev server and build; adds the Content-Security-Policy and `404.html` to the build |
| OpenAPI snapshot + `scripts/gen-api-types.mjs`     | `src/api/schema.ts`, the API's types; every request names an operation from it     |
| Plain CSS (`src/styles`)                           | The Night Shelf design, no UI kit                                                  |
| Fontsource (Playfair Display, DM Sans)             | Bundled variable fonts: no requests to third parties                               |
| Vitest + jsdom + Testing Library                   | Component, page and unit tests                                                     |
| ESLint (typescript-eslint, React Hooks) + Prettier | Lint and formatting                                                                |
| GitHub Actions + GitHub Pages                      | CI and hosting                                                                     |
| Docker (Node build, nginx)                         | Serves the built site in the local demo stack                                      |

---

## 📁 Repository Structure

```
bookstore-demo-web/
├── src/
│   ├── api/                  typed client, endpoints, schema.ts (generated)
│   ├── auth/                 session context and route guards
│   ├── cart/                 cart context (sessionStorage)
│   ├── components/           layout, book card and cover, buttons, fields, sequence diagram
│   ├── lib/                  covers, formatting, order steps, data hooks
│   ├── pages/                catalog, book, cart, orders, e-mails, account, sign-in, how it works
│   │   └── admin/            books, book form, authors, categories, customers
│   ├── styles/               tokens, base, layout, shop, pages + contrast.test.ts
│   ├── wake/                 health checks and the wake screen
│   ├── test/                 test setup and helpers
│   ├── config.ts             API URL, demo accounts and limits
│   └── App.tsx               routes
├── openapi/openapi.json      snapshot of the API's OpenAPI schema
├── scripts/
│   ├── gen-api-types.mjs     schema.ts from the snapshot (or a running API)
│   └── check-encoding.mjs    every text file is valid UTF-8
├── docker/nginx.conf         serves the built site, with a fallback to index.html
├── docs/                     demo GIFs and screenshots
├── public/favicon.svg
├── Dockerfile                build with Node, serve with nginx (local demo stack)
├── vite.config.ts
├── .env.example
└── .github/workflows/ci.yml  checks and the GitHub Pages deploy
```

---

## 🚀 Installation

### Prerequisites

| Tool                       | Version    | Needed for                |
| -------------------------- | ---------- | ------------------------- |
| 🟢 Node.js                 | 22.12+     | Option B and the checks   |
| 🐳 Docker + Docker Compose | Compose v2 | Option A                  |
| 🐙 Git                     | any        | Cloning both repositories |

Clone this repository next to the API's, so the API's Compose file finds it:

```bash
git clone https://github.com/pero-grubac/bookstore-demo-api.git
git clone https://github.com/pero-grubac/bookstore-demo-web.git
```

### Option A: the whole demo stack in Docker

The API repository's [`docker-compose.demo.yml`](https://github.com/pero-grubac/bookstore-demo-api/blob/master/docker-compose.demo.yml) builds this frontend (from `../bookstore-demo-web`, or `WEB_DIR`) together with the API and worker in one container, PostgreSQL and Valkey, all in demo mode, and loads the demo data.

```bash
cd bookstore-demo-api
docker compose -f docker-compose.demo.yml up --build
```

| Application   | URL                         |
| ------------- | --------------------------- |
| 🛒 Bookshop   | http://localhost:18101      |
| 📖 Swagger UI | http://localhost:18100/docs |

Reset the demo data, or remove everything the stack created:

```bash
docker compose -f docker-compose.demo.yml exec -T api python -m app.seed reset --yes
docker compose -f docker-compose.demo.yml down -v
docker image rm bs-demo-api bs-demo-web
```

### Option B: the dev server against a local API

Run the API locally first (see its README) and load its demo data with `python -m app.seed`. In development the API accepts browser requests from any `localhost` port.

```bash
cd bookstore-demo-web
npm ci
cp .env.example .env.local   # VITE_API_URL=http://localhost:8000
npm run dev                  # http://localhost:5173
```

Sign in with a demo account from [Live demo](#-live-demo).

---

## ⚙️ Configuration

All settings are read at build time.

| Variable       | Set in                                     | Default | Description                                                                                    |
| -------------- | ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `.env.local`, or the build in CI           | none    | The API's base URL, without a trailing slash; also the only address the CSP allows requests to |
| `BASE_PATH`    | CI, from GitHub Pages                      | `/`     | The site's path, e.g. `/bookstore-demo-web`                                                    |
| `API_URL`      | Repository variable (Settings → Variables) | none    | The deployed API's URL; CI passes it as `VITE_API_URL`, and deploys only when it is set        |

The demo's limits (copies per book, books per order, open orders, price and stock for demo admins, text lengths) are listed in [`src/config.ts`](src/config.ts) so the page can show them next to the fields. The API enforces them.

When the API changes, refresh the snapshot and the types from a running API:

```bash
npm run api:types -- --from http://localhost:8000/openapi.json
```

---

## 🧪 Testing

```bash
npm run check            # everything below, as CI runs it
npm run check:encoding   # every text file is valid UTF-8, without a BOM
npm run format:check     # Prettier
npm run lint             # ESLint
npm run api:check        # schema.ts matches the OpenAPI snapshot
npm run typecheck        # tsc
npm test                 # Vitest
```

| Suite                        |  Tests | What it covers                                                                                                                                                      |
| ---------------------------- | -----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api/client.test.ts`         |      9 | Request building, form login, a refused demo action, 422 mapped to fields, an unreachable API, 401 handling, missing path parameters, every operation in the schema |
| `pages/SignIn.test.tsx`      |      9 | Random demo customer, accounts without registration, Try as a customer and as an admin, failed sign-in, redirects, the role-aware return                            |
| `pages/Cart.test.tsx`        |      4 | Up to 3 copies, 5 books, placing the order and waiting for the e-mail, the server's demo limit                                                                      |
| `pages/Catalog.test.tsx`     |      2 | Shelves per category, search and filters through the API                                                                                                            |
| `pages/Orders.test.tsx`      |      3 | Cancel with confirmation, the status filter, admin status moves                                                                                                     |
| `pages/admin/admin.test.tsx` |      4 | A demo admin deletes only demo-created books, the owner deletes any, a 422 next to its field with the demo limits, a refused action's reason                        |
| `wake/health.test.ts`        |      4 | Backoff, ready, gives up after about two minutes, abort                                                                                                             |
| `wake/WakeGate.test.tsx`     |      3 | No flash when the API is awake, slow with Retry, "degraded" counts as awake                                                                                         |
| `styles/contrast.test.ts`    |     37 | WCAG AA contrast of every text colour on every surface, buttons, field borders, the focus ring, banners, badges and book covers                                     |
| **Total**                    | **75** |                                                                                                                                                                     |

---

## 🔄 CI/CD

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on pushes to `main` and `live-demo`, on pull requests, and by hand:

```mermaid
flowchart LR
    PUSH([push · PR · manual]) --> CHECK[Lint, test, build<br/>npm run check<br/>+ npm run build]
    CHECK -- "main, API_URL set,<br/>first attempt" --> PAGES[Deploy to GitHub Pages<br/>build with BASE_PATH<br/>upload + deploy]
    CHECK -- "main, re-run" --> RERUN[Deploy skipped on a re-run<br/>fails with a message]
```

| Job                            | What it does                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Lint, test, build**          | `npm ci`, `npm run check` (encoding, formatting, lint, API types, type check, tests), then a production build                                    |
| **Deploy to GitHub Pages**     | On `main` only, when the repository variable `API_URL` is set: builds with the API's URL and the Pages path, uploads the artifact and deploys it |
| **Deploy skipped on a re-run** | On a re-run of a `main` run: deploys nothing and fails with a message to start a new run                                                         |

- **To deploy again, start a new run; don't re-run an old one.** Each run uploads the Pages artifact once, and a second `github-pages` artifact in the same run would fail. Start a new run with Actions → CI → Run workflow on `main`.
- **Superseded runs are cancelled**, except on `main`, so a deploy is never stopped half-way. Deploys share one `pages` queue.
- **npm's cache** is kept by `actions/setup-node`.

---

## 🏗️ Architecture

The site is static files on GitHub Pages. The browser calls the API directly, with the token as a Bearer header; the API allows cross-origin requests only from `https://pero-grubac.github.io`. The API and the Celery worker run in one container on Render. In demo mode the worker records each e-mail in the `sent_emails` table instead of sending it. A scheduled GitHub Actions workflow in the API repository reloads the demo data every 6 hours.

```mermaid
flowchart LR
    B[Browser]
    GP[GitHub Pages<br/>HTML · JS · CSS]

    subgraph render["Render · one container (free plan)"]
        API[FastAPI]
        W[Celery worker]
    end

    subgraph neon["PostgreSQL · Neon"]
        DB[(books · orders<br/>customers)]
        SE[(sent_emails)]
    end

    KV[(Redis<br/>Render Key Value<br/>cache · task queue)]
    RESET[GitHub Actions<br/>reset every 6 h]

    B -- "loads the site" --> GP
    B -- "fetch + Bearer token<br/>(CORS)" --> API
    API --> DB
    API -- "cache · queue the e-mail task" --> KV
    KV -- "deliver the task" --> W
    W -- "record the e-mail" --> SE
    API -- "GET /emails" --> SE
    RESET -. "reload demo data" .-> neon
```

### Placing an order and the e-mail arriving

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (cart page)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant R as Redis
    participant W as Celery worker

    B->>API: POST /orders (Bearer token)
    API->>DB: lock the books' rows (SELECT … FOR UPDATE)
    API->>DB: check and reserve stock, save the order, COMMIT
    API->>R: queue send_order_confirmation(order id)
    API-->>B: 201 Created: the order, pending
    Note over B: the order is in:<br/>"Waiting for the worker…"
    R->>W: deliver the task
    W->>DB: read the order, record the e-mail (sent_emails)
    loop every 2 s, for up to a minute
        B->>API: GET /emails
        API-->>B: the newest e-mails
    end
    Note over B: the confirmation is there:<br/>"Sent by the worker", Open
```

The stock check and the reservation happen while the books' rows are locked, so two visitors can't buy the last copy twice. The e-mail is queued only after the commit; if the queue is down, the order is still placed and only the e-mail is skipped.

---

## 🎨 Design

**Night Shelf**: a dark bookshop with midnight surfaces, amber for actions and teal for links. The tokens are in [`src/styles/tokens.css`](src/styles/tokens.css).

| Token                                   | Colour                            | Used for                                    |
| --------------------------------------- | --------------------------------- | ------------------------------------------- |
| `--bg` · `--surface` · `--surface-2`    | `#13151d` · `#1c1f2b` · `#262a3a` | Page, panels, raised elements               |
| `--line` · `--field-line`               | `#333849` · `#72778f`             | Dividers, form field borders                |
| `--text` · `--muted` · `--placeholder`  | `#efe9dd` · `#aaa7b6` · `#9d9aab` | Text                                        |
| `--amber` · `--amber-2` · `--on-amber`  | `#f3b54a` · `#ffc867` · `#1b1505` | Primary buttons, their hover, text on amber |
| `--teal`                                | `#7cc8b6`                         | Links                                       |
| `--danger` · `--blue` · `--banner-text` | `#ff9a8b` · `#9db8ff` · `#f6dcaa` | Errors, the "paid" badge, the demo banner   |

- **Fonts:** Playfair Display for headings and DM Sans for text, both bundled as variable fonts.
- **Book covers** are a two-tone gradient chosen by author, with the title and author in light text.

Accessibility checks:

- **Contrast is tested.** `contrast.test.ts` runs in CI: every text colour on every surface is at least 4.5:1 (WCAG AA), field borders and the focus ring at least 3:1, and the same checks cover buttons, badges, banners and cover text.
- **Keyboard:** a "Skip to content" link, and a 3 px amber outline on `:focus-visible`. Unavailable buttons use `aria-disabled`, so they stay in the tab order and their reason is read on focus.
- **Screen readers:** the e-mail watch is a live region, book covers are decorative (the title is always in the text), and the sequence diagram has its steps as a text list.
- **Motion:** animations are switched off under `prefers-reduced-motion`.

| Catalog                                                                                     | Book page                                                                                |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![The catalog: shelves of books by category](docs/screenshots/catalog.webp)                 | ![A book page with its price, stock and the add-to-cart box](docs/screenshots/book.webp) |
| **My e-mails**                                                                              | **Admin: orders**                                                                        |
| ![The inbox with an order confirmation recorded by the worker](docs/screenshots/inbox.webp) | ![The admin's order desk with status buttons](docs/screenshots/admin-orders.webp)        |

<img src="docs/screenshots/phone-book.webp" alt="A book page on a phone" width="260">

---

## 🧭 Design Decisions

- **The API enforces every rule.** Role guards and disabled buttons only explain what the API would refuse: a customer who opens an admin page sees "Admins only", and the API answers 403 anyway.
- **Show the reason, don't hide the button.** A demo account sees every action. Those it can't do are disabled with the reason as a tooltip, and a refusal from the API shows the API's reason.
- **Typed against the real API.** `schema.ts` is generated from the API's OpenAPI snapshot, and every request names an operation such as `"GET /books/{book_id}"`. A call to an endpoint that doesn't exist fails the type check, and CI fails if the snapshot and `schema.ts` drift apart.
- **The session ends with the tab.** The token is kept in `sessionStorage` and sent as a Bearer header, with no cookies.
- **Nothing from third parties.** Fonts are bundled, and a Content-Security-Policy in the built page allows scripts, styles and fonts only from the site and network requests only to the API.
- **Expect a sleeping server.** The free API host sleeps, so the app waits for `/health` before it shows pages that need the API, and the How it works page opens without it.
- **Deep links on a static host.** The build copies `index.html` to `404.html`, so GitHub Pages serves the app for any path, such as `/orders`.
- **Covers without images.** The API stores no pictures, so covers are drawn from the title and author.

---

## 📄 License

[MIT](LICENSE)
