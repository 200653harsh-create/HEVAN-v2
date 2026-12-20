"use client";

import { useEffect, useRef, useState } from "react";
import { FETCH_TIMEOUT_MS } from "@/lib/constants";

interface Options<T> {
  /** Called when fetch succeeds within the timeout. Return the parsed data. */
  fetcher: () => Promise<T>;
  /** Hardcoded offline data to use if the fetch fails or times out. */
  fallback: T;
  /** Human-readable message shown alongside the fallback banner. */
  errorMessage?: string;
  /** ms before we give up and use the fallback. Defaults to project standard. */
  timeoutMs?: number;
  /** Extra values that should re-trigger the fetch, e.g. [search, page]. */
  deps?: unknown[];
  /** ms to debounce before firing (useful for search inputs). Default 0. */
  debounceMs?: number;
  /** When false the fetch is skipped (stays in loading state). Used for lazy, scroll-triggered sections. */
  enabled?: boolean;
}

interface Result<T> {
  data: T;
  loading: boolean;
  error: string | null;
  usingFallback: boolean;
  retry: () => void;
}

/**
 * Wraps a fetch in a Promise.race timeout + hardcoded fallback, per the
 * HEVAN network-resilience requirement (ISPs in the target region
 * throttle/block Jikan/MangaDex). Every catalog/search screen should use
 * this instead of hand-rolling its own try/catch + setTimeout.
 */
export function useFetchWithTimeout<T>({
  fetcher,
  fallback,
  errorMessage = "Network blocked. Using offline cache.",
  timeoutMs = FETCH_TIMEOUT_MS,
  deps = [],
  debounceMs = 0,
  enabled = true,
}: Options<T>): Result<T> {
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (!enabled) return;
    let isActive = true;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await Promise.race([
          fetcherRef.current(),
          new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), timeoutMs)
          ),
        ]);
        if (isActive) {
          setData(result);
          setUsingFallback(false);
          setLoading(false);
        }
      } catch {
        if (isActive) {
          setData(fallback);
          setUsingFallback(true);
          setError(errorMessage);
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(run, debounceMs);
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, retryTick, enabled]);

  const retry = () => setRetryTick((t) => t + 1);

  return { data, loading, error, usingFallback, retry };
}
