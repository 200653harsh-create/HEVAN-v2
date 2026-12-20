"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { Anime, WatchProgress } from "@/types/anime";
import { ReadProgress } from "@/types/manga";
import {
  WATCHLIST_KEY,
  HISTORY_KEY,
  MANGA_READLIST_KEY,
  MANGA_HISTORY_KEY,
} from "@/lib/constants";

interface AnimeContextValue {
  // Anime
  watchlist: Anime[];
  isInWatchlist: (malId: number) => boolean;
  toggleWatchlist: (anime: Anime) => void;
  history: WatchProgress[];
  recordProgress: (progress: WatchProgress) => void;
  getProgress: (malId: number) => WatchProgress | undefined;
  // Manga
  readlist: { id: string; title: string; coverUrl: string }[];
  isInReadlist: (mangaId: string) => boolean;
  toggleReadlist: (manga: { id: string; title: string; coverUrl: string }) => void;
  mangaHistory: ReadProgress[];
  recordReadProgress: (progress: ReadProgress) => void;
}

const AnimeContext = createContext<AnimeContextValue | undefined>(undefined);

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage full/unavailable — fail silently, in-memory state still works
  }
}

export function AnimeProvider({ children }: { children: ReactNode }) {
  const [watchlist, setWatchlist] = useState<Anime[]>([]);
  const [history, setHistory] = useState<WatchProgress[]>([]);
  const [readlist, setReadlist] = useState<
    { id: string; title: string; coverUrl: string }[]
  >([]);
  const [mangaHistory, setMangaHistory] = useState<ReadProgress[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage once on mount (client only)
  useEffect(() => {
    setWatchlist(readLS(WATCHLIST_KEY, []));
    setHistory(readLS(HISTORY_KEY, []));
    setReadlist(readLS(MANGA_READLIST_KEY, []));
    setMangaHistory(readLS(MANGA_HISTORY_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) writeLS(WATCHLIST_KEY, watchlist);
  }, [watchlist, hydrated]);

  useEffect(() => {
    if (hydrated) writeLS(HISTORY_KEY, history);
  }, [history, hydrated]);

  useEffect(() => {
    if (hydrated) writeLS(MANGA_READLIST_KEY, readlist);
  }, [readlist, hydrated]);

  useEffect(() => {
    if (hydrated) writeLS(MANGA_HISTORY_KEY, mangaHistory);
  }, [mangaHistory, hydrated]);

  const isInWatchlist = (malId: number) =>
    watchlist.some((a) => a.mal_id === malId);

  const toggleWatchlist = (anime: Anime) => {
    setWatchlist((prev) =>
      prev.some((a) => a.mal_id === anime.mal_id)
        ? prev.filter((a) => a.mal_id !== anime.mal_id)
        : [...prev, anime]
    );
  };

  const recordProgress = (progress: WatchProgress) => {
    setHistory((prev) => {
      const withoutCurrent = prev.filter((h) => h.malId !== progress.malId);
      // most recent first, cap at 30 entries
      return [progress, ...withoutCurrent].slice(0, 30);
    });
  };

  const getProgress = (malId: number) =>
    history.find((h) => h.malId === malId);

  const isInReadlist = (mangaId: string) =>
    readlist.some((m) => m.id === mangaId);

  const toggleReadlist = (manga: {
    id: string;
    title: string;
    coverUrl: string;
  }) => {
    setReadlist((prev) =>
      prev.some((m) => m.id === manga.id)
        ? prev.filter((m) => m.id !== manga.id)
        : [...prev, manga]
    );
  };

  const recordReadProgress = (progress: ReadProgress) => {
    setMangaHistory((prev) => {
      const withoutCurrent = prev.filter((h) => h.mangaId !== progress.mangaId);
      return [progress, ...withoutCurrent].slice(0, 30);
    });
  };

  return (
    <AnimeContext.Provider
      value={{
        watchlist,
        isInWatchlist,
        toggleWatchlist,
        history,
        recordProgress,
        getProgress,
        readlist,
        isInReadlist,
        toggleReadlist,
        mangaHistory,
        recordReadProgress,
      }}
    >
      {children}
    </AnimeContext.Provider>
  );
}

export function useAnime() {
  const ctx = useContext(AnimeContext);
  if (!ctx) throw new Error("useAnime must be used within AnimeProvider");
  return ctx;
}
