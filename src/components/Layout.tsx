import { startTransition, useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../cart/CartContext";
import { REPOS, SWAGGER_URL } from "../config";
import { initials } from "../lib/format";
import { Icon } from "./Icon";

type NavItem = { to: string; label: string; end?: boolean };

const CUSTOMER_NAV: NavItem[] = [
  { to: "/", label: "Catalog", end: true },
  { to: "/orders", label: "My orders" },
  { to: "/emails", label: "My e-mails" },
  { to: "/how-it-works", label: "How it works" },
];

const ADMIN_NAV: NavItem[] = [
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/books", label: "Books" },
  { to: "/admin/authors", label: "Authors" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/customers", label: "Customers" },
  { to: "/admin/emails", label: "E-mails" },
  { to: "/", label: "Shop", end: true },
  { to: "/how-it-works", label: "How it works" },
];

export function Layout({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // One transition: the guarded page never renders signed out, so it doesn't
  // record itself as the page to return to after the next sign-in.
  const leave = () =>
    startTransition(() => {
      signOut();
      void navigate("/signin");
    });

  const me = session?.me;
  const nav = me ? (me.is_admin ? ADMIN_NAV : CUSTOMER_NAV) : [];
  const role = me ? `${me.is_demo ? "demo " : ""}${me.is_admin ? "admin" : "customer"}` : "";

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="top">
        <Link className="brand" to={me?.is_admin ? "/admin/orders" : "/"}>
          <i aria-hidden="true" />
          Bookstore
        </Link>
        {me && (
          <nav className="nav" aria-label="Main">
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="top-right">
          {me ? (
            <>
              <Link className="who" to="/account">
                <b aria-hidden="true">{initials(me.full_name)}</b>
                <span className="who-text">
                  {me.full_name.split(" ")[0]} · {role}
                  <span className="visually-hidden">: your account</span>
                </span>
              </Link>
              <button type="button" className="btn btn-ghost signout" onClick={leave}>
                Sign out
              </button>
              {!me.is_admin && (
                <Link className="btn btn-primary cart-link" to="/cart">
                  <Icon name="cart" size={18} />
                  Cart <span className="cart-count">{count}</span>
                  <span className="visually-hidden">{count === 1 ? "book" : "books"}</span>
                </Link>
              )}
              <button
                type="button"
                className="menu-btn"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Icon name={menuOpen ? "close" : "menu"} />
                <span className="visually-hidden">Menu</span>
              </button>
            </>
          ) : (
            pathname !== "/signin" && (
              <Link className="btn btn-primary" to="/signin">
                Sign in
              </Link>
            )
          )}
        </div>
      </header>
      {me && menuOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Menu">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/account">Account · {me.full_name}</NavLink>
          <button type="button" className="link-button" onClick={leave}>
            Sign out
          </button>
        </nav>
      )}
      {me?.is_demo && (
        <p className="banner" role="note">
          <Icon name="info" size={18} />
          <span>Demo account: changes reset every few hours. Some actions are disabled.</span>
        </p>
      )}
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <footer className="foot">
        <span>A portfolio demo with public-domain books. No real orders, no real e-mail.</span>
        <span className="foot-links">
          <Link to="/how-it-works">How it works</Link>
          {SWAGGER_URL && <a href={SWAGGER_URL}>API docs (Swagger UI)</a>}
          <a href={REPOS.api}>API on GitHub</a>
          <a href={REPOS.web}>Frontend on GitHub</a>
        </span>
      </footer>
    </div>
  );
}
