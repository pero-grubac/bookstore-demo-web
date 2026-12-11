import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth, type Session } from "../auth/AuthContext";
import { Button, ErrorNotice, Field } from "../components/ui";
import { Icon } from "../components/Icon";
import {
  DEMO_ADMIN_EMAIL,
  DEMO_CUSTOMER_COUNT,
  DEMO_PASSWORD,
  SWAGGER_URL,
  demoCustomerEmail,
  randomCustomerEmail,
} from "../config";
import { useAction } from "../lib/useApi";

function homeFor(session: Session): string {
  return session.me.is_admin ? "/admin/orders" : "/";
}

const ADMIN_PAGE = /^\/admin(\/|\?|$)/;
const CUSTOMER_PAGE = /^\/(cart|orders|emails)(\/|\?|$)/;

/** Back to the page that asked for sign-in, if this account's role can use it. */
function destination(session: Session, from: string | undefined): string {
  if (!from) return homeFor(session);
  const usable = session.me.is_admin ? !CUSTOMER_PAGE.test(from) : !ADMIN_PAGE.test(from);
  return usable ? from : homeFor(session);
}

export function SignIn() {
  const { session, notice, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const { busy, error, run } = useAction();
  const [pending, setPending] = useState<"customer" | "admin" | "form" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (session && !busy) return <Navigate to={destination(session, from)} replace />;

  const go = async (which: "customer" | "admin" | "form", address: string, secret: string) => {
    setPending(which);
    const next = await run(() => signIn(address, secret));
    setPending(null);
    if (next) navigate(destination(next, from), { replace: true });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void go("form", email.trim(), password);
  };

  return (
    <section className="page signin">
      <div className="signin-hero">
        <h1>
          A small bookshop, <em>open all night</em>
        </h1>
        <p className="lede">
          A live demo of an online bookstore: a FastAPI API with PostgreSQL, a Redis cache and a
          Celery worker that sends the order e-mails. Pick a role to look around; no sign-up.
        </p>
      </div>

      {notice && (
        <p className="notice notice-info" role="status">
          <Icon name="info" />
          <span>{notice}</span>
        </p>
      )}
      <ErrorNotice error={error} />

      <div className="role-cards">
        <article className="role-card">
          <h2>Customer</h2>
          <p>
            Browse the shelves, order a few books, cancel an order and read its confirmation e-mail.
          </p>
          <Button
            variant="primary"
            busy={busy}
            onClick={() => void go("customer", randomCustomerEmail(), DEMO_PASSWORD)}
          >
            {pending === "customer" ? "Signing in…" : "Try as a customer"}
          </Button>
        </article>
        <article className="role-card">
          <h2>Admin</h2>
          <p>
            Manage books, authors and categories, move orders to paid and shipped, see customers.
          </p>
          <Button
            variant="primary"
            busy={busy}
            onClick={() => void go("admin", DEMO_ADMIN_EMAIL, DEMO_PASSWORD)}
          >
            {pending === "admin" ? "Signing in…" : "Try as an admin"}
          </Button>
        </article>
      </div>

      <div className="signin-more">
        <section className="panel credentials" aria-labelledby="accounts-title">
          <h2 id="accounts-title">Demo accounts</h2>
          <p>
            Password for all of them: <code>{DEMO_PASSWORD}</code>
          </p>
          <ul>
            <li>
              <code>{demoCustomerEmail(1)}</code> to{" "}
              <code>{demoCustomerEmail(DEMO_CUSTOMER_COUNT)}</code> (customers)
            </li>
            <li>
              <code>{DEMO_ADMIN_EMAIL}</code> (admin)
            </li>
          </ul>
          {SWAGGER_URL && (
            <p>
              Prefer the API itself? Open the <a href={SWAGGER_URL}>Swagger UI</a>, click{" "}
              <b>Authorize</b> and sign in with any of these accounts.
            </p>
          )}
          <p className="muted">
            The demo data resets every few hours. <Link to="/how-it-works">How it works</Link>
          </p>
        </section>

        <form className="panel signin-form" onSubmit={onSubmit} aria-labelledby="form-title">
          <h2 id="form-title">Sign in with an account</h2>
          <Field label="E-mail">
            {(props) => (
              <input
                {...props}
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={demoCustomerEmail(1)}
              />
            )}
          </Field>
          <Field label="Password">
            {(props) => (
              <input
                {...props}
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            )}
          </Field>
          <Button type="submit" busy={busy}>
            {pending === "form" ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </section>
  );
}
