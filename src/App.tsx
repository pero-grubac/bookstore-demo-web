import type { ReactNode } from "react";
import { Link, Navigate, Outlet, Route, Routes } from "react-router";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { RequireAdmin, RequireAuth, RequireCustomer } from "./auth/guards";
import { CartProvider } from "./cart/CartContext";
import { Layout } from "./components/Layout";
import { Empty } from "./components/ui";
import { Account } from "./pages/Account";
import { AdminAuthors } from "./pages/admin/AdminAuthors";
import { AdminBooks } from "./pages/admin/AdminBooks";
import { AdminCategories } from "./pages/admin/AdminCategories";
import { AdminCustomers } from "./pages/admin/AdminCustomers";
import { BookForm } from "./pages/admin/BookForm";
import { BookDetail } from "./pages/BookDetail";
import { Cart } from "./pages/Cart";
import { Catalog } from "./pages/Catalog";
import { Emails } from "./pages/Emails";
import { HowItWorks } from "./pages/HowItWorks";
import { Orders } from "./pages/Orders";
import { SignIn } from "./pages/SignIn";
import { WakeGate } from "./wake/WakeGate";

function NotFound() {
  return (
    <section className="page">
      <Empty title="This page isn't on any shelf">
        <p>
          <Link to="/">Back to the catalog</Link>
        </p>
      </Empty>
    </section>
  );
}

const signedIn = (page: ReactNode) => <RequireAuth>{page}</RequireAuth>;
const customer = (page: ReactNode) => signedIn(<RequireCustomer>{page}</RequireCustomer>);
const admin = (page: ReactNode) => signedIn(<RequireAdmin>{page}</RequireAdmin>);

function Shell() {
  const { session } = useAuth();
  return (
    <CartProvider owner={session?.me.id ?? null}>
      <Layout>
        <Outlet />
      </Layout>
    </CartProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        {/* Needs no API, so it opens even while the server wakes up. */}
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route
          element={
            <WakeGate>
              <Outlet />
            </WakeGate>
          }
        >
          <Route path="signin" element={<SignIn />} />
          <Route index element={signedIn(<Catalog />)} />
          <Route path="books/:id" element={signedIn(<BookDetail />)} />
          <Route path="account" element={signedIn(<Account />)} />
          <Route path="cart" element={customer(<Cart />)} />
          <Route path="orders" element={customer(<Orders />)} />
          <Route path="emails" element={customer(<Emails />)} />
          <Route path="emails/:id" element={customer(<Emails />)} />
          <Route path="admin" element={<Navigate to="/admin/orders" replace />} />
          <Route path="admin/orders" element={admin(<Orders admin />)} />
          <Route path="admin/books" element={admin(<AdminBooks />)} />
          <Route path="admin/books/new" element={admin(<BookForm />)} />
          <Route path="admin/books/:id" element={admin(<BookForm />)} />
          <Route path="admin/authors" element={admin(<AdminAuthors />)} />
          <Route path="admin/categories" element={admin(<AdminCategories />)} />
          <Route path="admin/customers" element={admin(<AdminCustomers />)} />
          <Route path="admin/emails" element={admin(<Emails admin />)} />
          <Route path="admin/emails/:id" element={admin(<Emails admin />)} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
