"use client";
import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import AnimeCard from "@/components/anime/AnimeCard";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useAnime } from "@/context/AnimeContext";
import { fetchCollectionPage, getCollection } from "@/lib/collections";
import { Anime } from "@/types/anime";

export default function BrowsePage() {
  const params = useParams();
  const def = getCollection(params?.id as string);
  const { isInWatchlist, toggleWatchlist } = useAnime();
  const { mature } = useSiteSettings();
  const [items, setItems] = useState<Anime[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const visibleItems = useAllowedAnime(items);

  const load = useCallback(async (p: number) => {
    if (!def) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCollectionPage(def, p, 24, mature);
      setItems((prev) => {
        const seen = new Set(prev.map((a) => a.mal_id));
        return [...prev, ...res.items.filter((a) => !seen.has(a.mal_id))];
      });
      setHasNext(res.hasNext);
      setPage(p);
    } catch {
      setError("Couldn't load this list — check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }, [def, mature]);

  useEffect(() => {
    setItems([]);
    setPage(1);
    load(1);
  }, [load]);

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "28px 24px 60px", flex: 1 }}>
        <Link href="/home" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#94a3b8", textDecoration: "none", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", marginBottom: "14px" }}>
          <ArrowLeft size={16} /> Home
        </Link>
        {!def ? (
          <p style={{ color: "#94a3b8" }}>That collection doesn&apos;t exist. <Link href="/home" style={{ color: "var(--accent)" }}>Back to home</Link></p>
        ) : (
          <>
            <h1 style={{ fontSize: "26px", fontWeight: 900, margin: "0 0 4px" }}>{def.title}</h1>
            <p style={{ margin: "0 0 24px", fontSize: "13px", color: "#64748b" }}>{def.blurb}</p>

            {error && (
              <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#fbbf24", fontSize: "13px", marginBottom: "16px" }}>
                <AlertCircle size={16} /> {error}
                <button onClick={() => load(page)} style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800 }}>Retry</button>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "18px" }}>
              {visibleItems.map((a) => <AnimeCard key={a.mal_id} anime={a} saved={isInWatchlist(a.mal_id)} onToggleSave={() => toggleWatchlist(a)} />)}
              {loading && items.length === 0 && Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)}
            </div>

            <div style={{ display: "flex", justifyContent: "center", marginTop: "28px" }}>
              {hasNext && (
                <button onClick={() => load(page + 1)} disabled={loading} className="glass-panel-teal" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 30px", borderRadius: "999px", color: "#fff", fontWeight: 800, fontSize: "12px", textTransform: "uppercase", cursor: loading ? "wait" : "pointer" }}>
                  {loading && <Loader2 size={14} className="skeleton-pulse" />} {loading ? "Loading…" : "Load more"}
                </button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
