"use client";
import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import AnimeCard from "@/components/anime/AnimeCard";
import FilterPanel, { EMPTY_FILTERS, FilterState, filtersActive } from "@/components/anime/FilterPanel";
import LoadMoreButton from "@/components/LoadMoreButton";
import { AlertCircle, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { usePaged } from "@/hooks/usePaged";
import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import { discoverPage } from "@/lib/discover";
import { fetchCollectionPage, getCollection } from "@/lib/collections";
import { FALLBACK_ANIME } from "@/data/failsafe/animeFailsafe";
import { useAnime } from "@/context/AnimeContext";
import { Anime } from "@/types/anime";

type Tab = "trending" | "latest" | "filter";
const keyOf = (a: Anime) => a.mal_id;

export default function CatalogPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("trending");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const { isInWatchlist, toggleWatchlist } = useAnime();
  const { mature } = useSiteSettings();

  const searching = search.trim().length > 0;
  const useFilters = searching || tab === "filter";

  const { items, loading, loadingMore, error, hasNext, loadMore, retry } = usePaged<Anime>(
    (page) => {
      if (useFilters) {
        return discoverPage({ q: search, options: filters.options, type: filters.type, status: filters.status, rating: filters.rating, minScore: filters.minScore, orderBy: filters.orderBy, excludeMature: !mature, includeAdult: mature }, page, 24);
      }
      return fetchCollectionPage(getCollection(tab === "latest" ? "latest" : "trending")!, page, 24, mature);
    },
    [search, tab, JSON.stringify(filters), mature],
    keyOf,
    { debounceMs: 450 }
  );

  const offline = error !== null && items.length === 0;
  const shown = useAllowedAnime(offline ? FALLBACK_ANIME : items);

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "40px 24px", flex: 1 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "16px", marginBottom: "24px" }}>
          <h1 style={{ fontSize: "22px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.1em", margin: 0 }}>
            Anime <span style={{ color: "var(--accent)" }}>Catalog</span>
          </h1>
          <div style={{ position: "relative", width: "100%", maxWidth: "340px" }}>
            <input type="text" placeholder="Search anime…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: "100%", background: "rgba(13,20,26,0.2)", backdropFilter: "blur(10px)", borderRadius: "99px", padding: "10px 16px 10px 38px", fontSize: "13px", color: "#fff", outline: "none", border: "1px solid rgba(var(--accent-rgb),0.3)" }} />
            <Search size={16} color="#64748b" style={{ position: "absolute", left: "14px", top: "12px" }} />
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
          {(["trending", "latest", "filter"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: "8px 18px", borderRadius: "999px", background: tab === t && !searching ? "var(--accent-dark)" : "rgba(13,20,26,0.3)", color: tab === t && !searching ? "#fff" : "#94a3b8", border: "1px solid rgba(255,255,255,0.08)", fontSize: "12px", fontWeight: 700, textTransform: "capitalize", cursor: "pointer" }}>
              {t === "filter" ? <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><SlidersHorizontal size={13} /> Filters{filtersActive(filters) ? " •" : ""}</span> : t}
            </button>
          ))}
        </div>

        {(tab === "filter" || searching) && <FilterPanel value={filters} onChange={setFilters} mature={mature} />}

        {error && (
          <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "12px", background: "rgba(245,158,11,0.1)", marginBottom: "20px", color: "#f59e0b", flexWrap: "wrap" }}>
            <span style={{ display: "flex", gap: "10px", alignItems: "center", fontSize: "13px", fontWeight: 700 }}><AlertCircle size={18} /> {offline ? "Network blocked. Showing the offline cache." : error}</span>
            <button onClick={retry} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}><RotateCcw size={13} /> Retry</button>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "20px" }}>
          {loading
            ? Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)
            : shown.map((anime) => <AnimeCard key={anime.mal_id} anime={anime} saved={isInWatchlist(anime.mal_id)} onToggleSave={() => toggleWatchlist(anime)} />)}
        </div>
        {!loading && shown.length === 0 && !error && <p style={{ textAlign: "center", color: "#64748b", fontSize: "13px", marginTop: "30px" }}>No anime match these filters.</p>}

        {!offline && !loading && <LoadMoreButton hasNext={hasNext} loading={loadingMore} count={shown.length} onClick={loadMore} />}
      </main>
    </div>
  );
}
