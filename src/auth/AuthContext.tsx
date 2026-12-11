import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { configureClient } from "../api/client";
import { api } from "../api/endpoints";
import type { CustomerRead } from "../api/schema";

/** A signed-in visitor. Kept in sessionStorage: it ends with the browser tab. */
export type Session = {
  token: string;
  /** Epoch ms when the token expires (demo tokens last 60 minutes). */
  expiresAt: number;
  me: CustomerRead;
};

type AuthValue = {
  session: Session | null;
  /** Why the visitor was signed out, shown on the sign-in screen. */
  notice: string | null;
  signIn: (email: string, password: string) => Promise<Session>;
  signOut: (notice?: string) => void;
  setMe: (me: CustomerRead) => void;
};

const STORAGE_KEY = "bookstore.session";
const AuthContext = createContext<AuthValue | null>(null);

// The client reads the token from here, so requests made during sign-in
// (GET /customers/me) already carry it.
let currentToken: string | null = null;
configureClient({ token: () => currentToken });

function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const session = raw ? (JSON.parse(raw) as Session) : null;
    if (session && session.expiresAt > Date.now() && session.token && session.me) return session;
  } catch {
    // Unreadable: start signed out.
  }
  sessionStorage.removeItem(STORAGE_KEY);
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    const loaded = loadSession();
    currentToken = loaded?.token ?? null;
    return loaded;
  });
  const [notice, setNotice] = useState<string | null>(null);

  const store = useCallback((next: Session | null) => {
    currentToken = next?.token ?? null;
    if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(STORAGE_KEY);
    setSession(next);
  }, []);

  const signOut = useCallback(
    (reason?: string) => {
      store(null);
      setNotice(reason ?? null);
    },
    [store],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const token = await api.login(email, password);
      currentToken = token.access_token;
      try {
        const me = await api.me();
        const next = {
          token: token.access_token,
          expiresAt: Date.now() + token.expires_in * 1000,
          me,
        };
        store(next);
        setNotice(null);
        return next;
      } catch (error) {
        currentToken = null;
        throw error;
      }
    },
    [store],
  );

  const setMe = useCallback(
    (me: CustomerRead) => {
      if (session) store({ ...session, me });
    },
    [session, store],
  );

  // A 401 on any request means the token is gone or expired.
  useEffect(() => {
    configureClient({
      onUnauthorized: () => signOut("Your session has ended. Please sign in again."),
    });
  }, [signOut]);

  // Sign out when the token expires, rather than on the next failed request.
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => signOut("Your session has expired. Sign in again to go on."),
      Math.max(0, session.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session, signOut]);

  const value = useMemo(
    () => ({ session, notice, signIn, signOut, setMe }),
    [session, notice, signIn, signOut, setMe],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth outside AuthProvider");
  return value;
}

/** The signed-in visitor; only for pages behind RequireAuth. */
export function useMe(): CustomerRead {
  const { session } = useAuth();
  if (!session) throw new Error("useMe without a session");
  return session.me;
}
