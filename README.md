# Bookstore demo: web frontend

The frontend of the Bookstore live demo: a small online bookshop where you can
browse public-domain classics, order a few books, read the confirmation e-mail
the background worker "sent", and, as an admin, manage the catalog and move
orders from pending to shipped. The API it talks to is
[bookstore-demo-api](https://github.com/pero-grubac/bookstore-demo-api)
(FastAPI, PostgreSQL, Redis and a Celery worker).

## Live demo

<!-- FRONTEND_URL and API_URL are replaced with the real addresses at launch. -->

**[Open the bookshop](FRONTEND_URL)** · [API docs (Swagger UI)](API_URL/docs)

- **Accounts:** on the sign-in page, "Try as a customer" or "Try as an admin"
  signs you in with a demo account. To sign in by hand, or in Swagger's
  **Authorize**, use `demo.customer1@example.com` to
  `demo.customer5@example.com`, or `demo.admin@example.com`, all with the
  password `bookstore-demo`.
- **The first load can take about a minute.** The API runs on a free plan that
  sleeps after 15 minutes without visitors; the page says so while it wakes up.
- **Everything resets every 6 hours.** Orders, edits and new books disappear,
  and the demo limits start again. Demo accounts can't do everything: some
  actions are disabled, and the page says why.

| Catalog                                                                                     | Book page                                                                                |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![The catalog: shelves of books by category](docs/screenshots/catalog.webp)                 | ![A book page with its price, stock and the add-to-cart box](docs/screenshots/book.webp) |
| **My e-mails**                                                                              | **Admin: orders**                                                                        |
| ![The inbox with an order confirmation recorded by the worker](docs/screenshots/inbox.webp) | ![The admin's order desk with status buttons](docs/screenshots/admin-orders.webp)        |

<img src="docs/screenshots/phone-book.webp" alt="A book page on a phone" width="260">

## Stack

- React 19, TypeScript and Vite; React Router for pages.
- No UI kit: a few own components and plain CSS (`src/styles`), in a dark
  "Night Shelf" design. Fonts (Playfair Display and DM Sans) are bundled, so
  the page makes no requests to third parties; a Content-Security-Policy in
  the built page allows network requests only to the API.
- The API client (`src/api`) is typed against the API's OpenAPI schema:
  `openapi/openapi.json` is a snapshot of it, and `src/api/schema.ts` is
  generated from the snapshot. Every request names an operation from that
  schema, such as `"GET /books/{book_id}"`, so a call to an endpoint that
  doesn't exist fails the type check.
- Vitest and Testing Library for tests; ESLint and Prettier.

## Run it against a local API

You need Node 22.12 or newer, and the API running locally (see the API's
README). In development the API accepts browser requests from any
`localhost` port.

```bash
npm ci
cp .env.example .env.local   # VITE_API_URL=http://localhost:8000
npm run dev                  # http://localhost:5173
```

Sign in with one of the demo accounts. The API has them once its demo data is
loaded (`python -m app.seed`): `demo.customer1@example.com` to
`demo.customer5@example.com`, or `demo.admin@example.com`, all with the password
`bookstore-demo`.

### Or run the whole demo with Docker

The API repository has a Compose file that builds this frontend (from a
`bookstore-demo-web` folder next to the API's) together with the API, the
worker, PostgreSQL and Valkey, all in demo mode:

```bash
# in bookstore-demo-api
docker compose -f docker-compose.demo.yml up --build
```

The frontend is then on http://localhost:18101 and the API on
http://localhost:18100. The [`Dockerfile`](Dockerfile) builds the site and
serves it with nginx; it is only for running locally, the live demo is on
GitHub Pages. See the API's `DEPLOY.md`, "Run the live demo locally".

## Configuration

| Variable       | Where                                 | What                                                          |
| -------------- | ------------------------------------- | ------------------------------------------------------------- |
| `VITE_API_URL` | `.env.local`, or the build in CI      | The API's base URL, without a trailing slash                  |
| `BASE_PATH`    | Set by CI from GitHub Pages           | The site's path, e.g. `/bookstore-demo-web`; `/` when not set |
| `API_URL`      | Repository variable (Settings → Vars) | The deployed API's URL, copied from the Render service's page |

The demo's limits (copies per book, books per order, allowed price and stock
for demo admins, text lengths) are shown next to the fields they apply to.
They are listed in `src/config.ts` and enforced by the API.

## Checks

```bash
npm run check   # all of the below, as CI runs them
npm run check:encoding   # every text file is valid UTF-8
npm run format:check
npm run lint
npm run api:check        # schema.ts matches the OpenAPI snapshot
npm run typecheck
npm test
```

When the API changes, refresh the snapshot and the types from a running API:

```bash
npm run api:types -- --from http://localhost:8000/openapi.json
```

## How a few things work

- **Waking the API.** The API runs on Render's free plan, which sleeps after
  15 minutes without visitors. On load the app calls `/health`, retrying with
  backoff (1, 2, 3, 5, 8, then every 10 s). After two minutes it says "Taking
  longer than usual" and offers Retry. If the API is awake, nothing shows.
- **Signing in.** "Try as a customer" signs in with one of the five demo
  customers at random; "Try as an admin" uses the demo admin. The token is
  kept in `sessionStorage` (it ends with the tab) and sent as a Bearer token;
  no cookies.
- **Demo rules.** The API enforces them and answers 403 with the reason; the
  app shows that reason. Actions a demo account can't do are visibly disabled,
  with the reason as a tooltip (also on keyboard focus).
- **Deep links on GitHub Pages.** The build copies `index.html` to `404.html`,
  so Pages serves the app for any path, such as `/orders`.

## Deploy (GitHub Pages)

The `CI` workflow lints, tests and builds every push and pull request. On
`main` it also deploys to GitHub Pages, but only when the repository variable
`API_URL` is set (Settings → Pages: source "GitHub Actions").

**To deploy again, start a new run; don't re-run an old one.** Each run uploads
the Pages artifact exactly once: re-running the deploy job in the same run
would upload a second `github-pages` artifact and fail. A re-run therefore
skips the deploy and says so. Start a new run with Actions → CI → Run workflow
on `main`.
