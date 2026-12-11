import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { Empty } from "../components/ui";
import { useAuth } from "./AuthContext";

/** Pages for signed-in visitors; others go to the sign-in screen and come back. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const location = useLocation();
  if (!session) {
    const from = location.pathname + location.search;
    return <Navigate to="/signin" replace state={{ from }} />;
  }
  return <>{children}</>;
}

/** Admin pages. The API refuses non-admins anyway; this only explains it. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session?.me.is_admin) {
    return (
      <section className="page">
        <Empty title="Admins only">
          <p>
            This page is for the admin account. <Link to="/signin">Sign in as an admin</Link> to see
            it.
          </p>
        </Empty>
      </section>
    );
  }
  return <>{children}</>;
}

/** The cart and the customer's own lists, which an admin's account doesn't use. */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (session?.me.is_admin) {
    return (
      <section className="page">
        <Empty title="This page is for customers">
          <p>
            Admins manage orders in <Link to="/admin/orders">Orders</Link> and read every e-mail in{" "}
            <Link to="/admin/emails">E-mails</Link>.
          </p>
        </Empty>
      </section>
    );
  }
  return <>{children}</>;
}
