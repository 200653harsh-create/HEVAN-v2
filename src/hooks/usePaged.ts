"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface PagedResult<T> {
  items: T[];
  hasNext: boolean;
}

/**
 * "Load more" pagination. Resets and loads page 1 whenever `deps` change,
 * appends (de-duplicated) on loadMore, and ignores answers from stale requests.
 */
export function usePaged<T>(
  fetchPage: (page: number) => Promise<PagedResult<T>>,
  deps: unknown[],
  keyOf: (item: T) => string | number,
  opts: { enabled?: boolean; debounceMs?: number } = {}
) {
  const { enabled = true, debounceMs = 0 } = opts;
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const fetchRef = useRef(fetchPage);
  const keyRef = useRef(keyOf);
  fetchRef.current = fetchPage;
  keyRef.current = keyOf;

  const load = useCallback(async (target: number, reset: boolean) => {
    const id = ++requestId.current;
    if (reset) setLoading(true);
    else setLoadingMore(true);
    setError(null);
    try {
      const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 18000));
      const res = await Promise.race([fetchRef.current(target), timeout]);
      if (id !== requestId.current) return;
      setItems((prev) => {
        const base = reset ? [] : prev;
        const seen = new Set(base.map((i) => keyRef.current(i)));
        return [...base, ...res.items.filter((i) => !seen.has(keyRef.current(i)))];
      });
      setHasNext(res.hasNext);
      setPage(target);
    } catch {
      if (id === requestId.current) setError("Couldn't load — check your connection and retry.");
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => load(1, true), debounceMs);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled]);

  return {
    items,
    loading,
    loadingMore,
    error,
    hasNext,
    loadMore: () => load(page + 1, false),
    retry: () => (items.length ? load(page + 1, false) : load(1, true)),
  };
}
