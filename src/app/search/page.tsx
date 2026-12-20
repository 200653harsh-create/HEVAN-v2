"use client";
import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import AnimeCard from "@/components/anime/AnimeCard";
import MangaCard from "@/components/manga/MangaCard";
import FilterPanel, { EMPTY_FILTERS, FilterState, filtersActive } from "@/components/anime/FilterPanel";
import LoadMoreButton from "@/components/LoadMoreButton";
import { AlertCircle, BookOpen, RotateCcw, Search as SearchIcon, SlidersHorizontal, Tv } from "lucide-react";
import { usePaged } from "@/hooks/usePaged";
import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import { discoverPage } from "@/lib/discover";
import { fetchMangaPage } from "@/lib/mangaClient";
import { useAnime } from "@/context/AnimeContext";
import type { Anime } from "@/types/anime";
import type { Manga } from "@/types/manga";

const animeKey = (a: Anime) => a.mal_id;
const mangaKey = (m: Manga) => m.id;

function ErrorBar({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#fbbf24", fontSize: "12px", marginBottom: "14px" }}>
      <AlertCircle size={15} /> {text}
      <button onClick={onRetry} style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800, fontSize: "11px" }}><RotateCcw size={11} /> Retry</button>
    </div>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const { isInWatchlist, toggleWatchlist } = useAnime();
  const { mature } = useSiteSettings();

  const q = query.trim();
  const animeActive = q.length > 0 || filtersActive(filters);

  const anime = usePaged<Anime>(
    (page) => discoverPage({ q, options: filters.options, type: filters.type, status: filters.status, rating: filters.rating, minScore: filters.minScore, orderBy: filters.orderBy, excludeMature: !mature, includeAdult: mature }, page, 24),
    [q, JSON.stringify(filters), mature],
    animeKey,
    { enabled: animeActive, debounceMs: 450 }
  );
  const manga = usePaged<Manga>((page) => fetchMangaPage(q, page), [q], mangaKey, { enabled: q.length > 0, debounceMs: 450 });
  const animeShown = useAllowedAnime(animeActive ? anime.items : []);

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "40px 24px", flex: 1 }}>
        <h1 style={{ fontSize: "22px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 22px" }}>Search</h1>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 320px", maxWidth: "520px" }}>
            <input autoFocus type="text" placeholder="Search anime & manga…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ width: "100%", background: "rgba(13,20,26,0.2)", backdropFilter: "blur(10px)", borderRadius: "99px", padding: "12px 16px 12px 42px", fontSize: "14px", color: "#fff", outline: "none", border: "1px solid rgba(var(--accent-rgb),0.3)" }} />
            <SearchIcon size={18} color="#64748b" style={{ position: "absolute", left: "14px", top: "13px" }} />
          </div>
          <button onClick={() => setShowFilters((s) => !s)} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "11px 20px", borderRadius: "999px", fontSize: "12px", fontWeight: 800, cursor: "pointer", background: showFilters ? "var(--accent-dark)" : "rgba(13,20,26,0.3)", color: showFilters ? "#fff" : "#94a3b8", border: "1px solid rgba(255,255,255,0.1)" }}>
            <SlidersHorizontal size={14} /> Filters{filtersActive(filters) ? ` · ${filters.options.length || "on"}` : ""}
          </button>
        </div>

        {showFilters && <FilterPanel value={filters} onChange={setFilters} mature={mature} />}

        {!animeActive ? (
          <p style={{ color: "#64748b", fontSize: "13px" }}>Type a title, or open Filters and pick genres, themes or a demographic to browse.</p>
        ) : (
          <>
            <section style={{ marginBottom: "44px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 900, textTransform: "uppercase", color: "var(--accent)", margin: "0 0 16px", display: "flex", alignItems: "center", gap: "8px" }}><Tv size={16} /> Anime</h2>
              {anime.error && <ErrorBar text={anime.error} onRetry={anime.retry} />}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "18px" }}>
                {anime.loading
                  ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)
                  : animeShown.map((a) => <AnimeCard key={a.mal_id} anime={a} saved={isInWatchlist(a.mal_id)} onToggleSave={() => toggleWatchlist(a)} />)}
              </div>
              {!anime.loading && animeShown.length === 0 && !anime.error && <p style={{ fontSize: "13px", color: "#64748b" }}>No anime found.</p>}
              {!anime.loading && <LoadMoreButton hasNext={anime.hasNext} loading={anime.loadingMore} count={animeShown.length} onClick={anime.loadMore} />}
            </section>

            {q.length > 0 && (
              <section>
                <h2 style={{ fontSize: "14px", fontWeight: 900, textTransform: "uppercase", color: "#f59e0b", margin: "0 0 16px", display: "flex", alignItems: "center", gap: "8px" }}><BookOpen size={16} /> Manga</h2>
                {manga.error && <ErrorBar text={manga.error} onRetry={manga.retry} />}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "18px" }}>
                  {manga.loading
                    ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)
                    : manga.items.map((m) => <MangaCard key={m.id} manga={m} />)}
                </div>
                {!manga.loading && manga.items.length === 0 && !manga.error && <p style={{ fontSize: "13px", color: "#64748b" }}>No manga found.</p>}
                {!manga.loading && <LoadMoreButton hasNext={manga.hasNext} loading={manga.loadingMore} count={manga.items.length} onClick={manga.loadMore} accent="#f59e0b" />}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
