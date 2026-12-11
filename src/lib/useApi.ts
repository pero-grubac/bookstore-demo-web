import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";

export type ApiState<T> = {
  /** The latest answer; kept while a new one loads, so lists don't flicker. */
  data: T | undefined;
  error: ApiError | null;
  loading: boolean;
  reload: () => void;
  /** Change the data locally after an action (e.g. an order's new status). */
  setData: (update: (current: T | undefined) => T | undefined) => void;
};

export function asApiError(error: unknown): ApiError {
  return error instanceof ApiError
    ? error
    : new ApiError(0, error instanceof Error ? error.message : "Something went wrong.");
}

type Result<T> = { key: string; data: T | undefined; error: ApiError | null };

/**
 * Load data from the API. `key` names what is loaded (e.g. the filters); when
 * it changes, the data is loaded again and answers to older keys are dropped.
 */
export function useApi<T>(load: (signal: AbortSignal) => Promise<T>, key: string): ApiState<T> {
  const [nonce, setNonce] = useState(0);
  const requestKey = `${key}#${nonce}`;
  const [result, setResult] = useState<Result<T>>({ key: "", data: undefined, error: null });
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    const controller = new AbortController();
    loadRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, data, error: null });
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) {
          setResult((current) => ({ ...current, key: requestKey, error: asApiError(reason) }));
        }
      },
    );
    return () => controller.abort();
  }, [requestKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback(
    (update: (current: T | undefined) => T | undefined) =>
      setResult((current) => ({ ...current, data: update(current.data) })),
    [],
  );
  return {
    data: result.data,
    error: result.key === requestKey ? result.error : null,
    loading: result.key !== requestKey,
    reload,
    setData,
  };
}

export type Paged<T> = ApiState<{ key: string; items: T[]; more: boolean }> & {
  items: T[];
  more: boolean;
  loadMore: () => void;
  /** Change loaded items locally after an action; later pages keep the change. */
  setItems: (update: (items: T[]) => T[]) => void;
};

/**
 * A list loaded a page at a time with the API's `skip` and `limit`. The API
 * sends no totals, so a full page means there may be more.
 */
export function usePagedApi<T>(
  fetchPage: (skip: number, limit: number, signal: AbortSignal) => Promise<T[]>,
  key: string,
  pageSize: number,
): Paged<T> {
  const [pages, setPages] = useState({ key, count: 1 });
  const count = pages.key === key ? pages.count : 1;
  const loaded = useRef<{ key: string; items: T[] }>({ key: "", items: [] });

  const state = useApi(async (signal) => {
    const skip = (count - 1) * pageSize;
    const before = loaded.current.key === key ? loaded.current.items.slice(0, skip) : [];
    const page = await fetchPage(skip, pageSize, signal);
    const items = [...before, ...page];
    loaded.current = { key, items };
    return { key, items, more: page.length === pageSize };
  }, `${key}:${count}`);

  // While a new filter loads, show nothing from the old one.
  const fresh = state.data?.key === key ? state.data : undefined;
  const loadMore = useCallback(() => setPages({ key, count: count + 1 }), [key, count]);
  const { setData } = state;
  const setItems = useCallback(
    (update: (items: T[]) => T[]) => {
      loaded.current = { ...loaded.current, items: update(loaded.current.items) };
      setData((data) => data && { ...data, items: update(data.items) });
    },
    [setData],
  );
  return {
    ...state,
    items: fresh?.items ?? [],
    more: fresh?.more ?? false,
    loadMore,
    setItems,
  };
}

/** Run an action (a button press) and keep its error and busy state. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const run = useCallback(async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (reason) {
      setError(asApiError(reason));
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}
