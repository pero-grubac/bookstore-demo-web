import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { BookRead } from "../api/schema";
import { DEMO_LIMITS } from "../config";

export type CartLine = {
  bookId: number;
  title: string;
  authorId: number;
  authorName: string;
  /** The catalog price when added; the API sets the real price on the order. */
  price: string;
  quantity: number;
};

type CartValue = {
  lines: CartLine[];
  count: number;
  total: number;
  /** Why `book` can't be added (a demo limit), or null if it can. */
  addBlockedReason: (bookId: number) => string | null;
  add: (book: BookRead, quantity: number) => void;
  setQuantity: (bookId: number, quantity: number) => void;
  remove: (bookId: number) => void;
  clear: () => void;
};

export const QUANTITY_LIMIT_REASON = `Demo limit: up to ${DEMO_LIMITS.quantityPerBook} copies of a book per order.`;
export const LINES_LIMIT_REASON = `Demo limit: up to ${DEMO_LIMITS.booksPerOrder} different books per order.`;

const STORAGE_KEY = "bookstore.cart";
const CartContext = createContext<CartValue | null>(null);

function loadLines(): CartLine[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const lines = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(lines) ? lines : [];
  } catch {
    return [];
  }
}

/** The cart lives in sessionStorage, per browser tab; `owner` empties it on a new sign-in. */
export function CartProvider({ owner, children }: { owner: number | null; children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadLines);
  const [cartOwner, setCartOwner] = useState(owner);

  // A different account (or signing out) starts with an empty cart.
  if (owner !== cartOwner) {
    setCartOwner(owner);
    setLines([]);
  }

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const addBlockedReason = useCallback(
    (bookId: number) => {
      const line = lines.find((l) => l.bookId === bookId);
      if (line) return line.quantity >= DEMO_LIMITS.quantityPerBook ? QUANTITY_LIMIT_REASON : null;
      return lines.length >= DEMO_LIMITS.booksPerOrder ? LINES_LIMIT_REASON : null;
    },
    [lines],
  );

  const add = useCallback((book: BookRead, quantity: number) => {
    setLines((current) => {
      const existing = current.find((l) => l.bookId === book.id);
      if (existing) {
        return current.map((l) =>
          l.bookId === book.id
            ? { ...l, quantity: Math.min(DEMO_LIMITS.quantityPerBook, l.quantity + quantity) }
            : l,
        );
      }
      if (current.length >= DEMO_LIMITS.booksPerOrder) return current;
      return [
        ...current,
        {
          bookId: book.id,
          title: book.title,
          authorId: book.author.id,
          authorName: book.author.name,
          price: book.price,
          quantity: Math.min(DEMO_LIMITS.quantityPerBook, quantity),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((bookId: number, quantity: number) => {
    const clamped = Math.max(1, Math.min(DEMO_LIMITS.quantityPerBook, quantity));
    setLines((current) =>
      current.map((l) => (l.bookId === bookId ? { ...l, quantity: clamped } : l)),
    );
  }, []);

  const remove = useCallback((bookId: number) => {
    setLines((current) => current.filter((l) => l.bookId !== bookId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(() => {
    const count = lines.reduce((sum, l) => sum + l.quantity, 0);
    const total = lines.reduce((sum, l) => sum + Number(l.price) * l.quantity, 0);
    return { lines, count, total, addBlockedReason, add, setQuantity, remove, clear };
  }, [lines, addBlockedReason, add, setQuantity, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart outside CartProvider");
  return value;
}
