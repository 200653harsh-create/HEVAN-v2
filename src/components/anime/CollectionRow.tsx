"use client";

import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React, { useRef } from "react";
import Link from "next/link";
import { AlertCircle, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import AnimeCard from "@/components/anime/AnimeCard";
import { useAnime } from "@/context/AnimeContext";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { useInView } from "@/hooks/useInView";
import { CollectionDef, fetchCollectionPage } from "@/lib/collections";
import { Anime } from "@/types/anime";

const ROW_ITEMS = 18;

export default function CollectionRow({ def }: { def: CollectionDef }) {
  const { ref, inView } = useInView<HTMLElement>("400px");
  const { isInWatchlist, toggleWatchlist } = useAnime();
  const { mature } = useSiteSettings();
  const scroller = useRef<HTMLDivElement>(null);

  const { data, loading, error, retry } = useFetchWithTimeout<Anime[]>({
    fetcher: async () => (await fetchCollectionPage(def, 1, ROW_ITEMS, mature)).items,
    fallback: [],
    errorMessage: "Couldn't load this collection.",
    enabled: inView, // only fetch once the row is about to scroll into view
    deps: [mature],
    timeoutMs: 14000,
  });

  const visible = useAllowedAnime(data);
  const scrollBy = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.85, behavior: "smooth" });
  const accent = def.group === "genre" ? "#f59e0b" : "var(--accent)";

  return (
    <section ref={ref} style={{ marginBottom: "34px" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "12px", marginBottom: "12px" }}>
        <div>
          <h2 style={{ fontSize: "17px", fontWeight: 900, margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ width: "4px", height: "18px", borderRadius: "2px", background: accent, boxShadow: `0 0 10px ${accent}` }} />
            {def.title}
          </h2>
          <p style={{ margin: "3px 0 0 14px", fontSize: "11px", color: "#64748b" }}>{def.blurb}</p>
        </div>
        <Link
          href={`/browse/${def.id}`}
          className="glass-card"
          style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "7px 14px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, color: accent, textDecoration: "none", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}
        >
          See all <ChevronRight size={14} />
        </Link>
      </div>

      {error && !loading && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#fbbf24", fontSize: "12px", marginBottom: "10px" }}>
          <AlertCircle size={14} /> {error}
          <button onClick={retry} style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800, fontSize: "11px" }}>
            <RotateCcw size={11} /> Retry
          </button>
        </div>
      )}

      <div style={{ position: "relative" }} className="z-row">
        <button className="z-row-arrow left" onClick={() => scrollBy(-1)} aria-label="Scroll left"><ChevronLeft size={20} /></button>
        <button className="z-row-arrow right" onClick={() => scrollBy(1)} aria-label="Scroll right"><ChevronRight size={20} /></button>
        <div ref={scroller} className="z-row-scroller">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card z-row-item" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)
            : visible.map((anime) => (
                <div key={anime.mal_id} className="z-row-item">
                  <AnimeCard anime={anime} saved={isInWatchlist(anime.mal_id)} onToggleSave={() => toggleWatchlist(anime)} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
