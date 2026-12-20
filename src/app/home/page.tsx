"use client";
import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import CircularCarousel from "@/components/anime/CircularCarousel";
import LatestEpisodes from "@/components/anime/LatestEpisodes";
import CollectionRow from "@/components/anime/CollectionRow";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { getHeroAnimeResilient } from "@/lib/animeSource";
import { COLLECTIONS } from "@/lib/collections";
import { FALLBACK_ANIME } from "@/data/failsafe/animeFailsafe";
import { useAnime } from "@/context/AnimeContext";
import { Anime } from "@/types/anime";

export default function HomePage() {
  const { mature } = useSiteSettings();
  const { data: hero, loading } = useFetchWithTimeout<Anime[]>({
    fetcher: () => getHeroAnimeResilient(mature),
    fallback: FALLBACK_ANIME,
    timeoutMs: 12000,
    deps: [mature],
  });
  const { history } = useAnime();
  const heroAllowed = useAllowedAnime(hero);
  const categories = COLLECTIONS.filter((c) => c.group === "category");
  const genres = COLLECTIONS.filter((c) => c.group === "genre");

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "28px 24px 60px", flex: 1 }}>
        {loading ? (
          <div className="skeleton-pulse glass-panel" style={{ width: "100%", height: "clamp(330px, 40vw, 440px)", borderRadius: "22px", marginBottom: "26px" }} />
        ) : (
          <CircularCarousel items={heroAllowed} />
        )}

        <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "6px", marginBottom: "26px" }} className="z-row-scroller">
          {genres.map((g) => (
            <Link key={g.id} href={`/browse/${g.id}`} className="glass-card" style={{ flex: "0 0 auto", padding: "7px 16px", borderRadius: "999px", fontSize: "12px", fontWeight: 800, color: "#e2e8f0", textDecoration: "none" }}>
              {g.title}
            </Link>
          ))}
        </div>

        {history.length > 0 && (
          <section style={{ marginBottom: "34px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 900, margin: "0 0 12px" }}>Continue watching</h2>
            <div className="z-row-scroller">
              {history.slice(0, 12).map((h) => (
                <Link key={h.malId} href={`/watch/${h.malId}?ep=${h.episode}`} className="glass-card z-row-item" style={{ textDecoration: "none", borderRadius: "16px", overflow: "hidden" }}>
                  <div style={{ aspectRatio: "3/4", background: "#0b0f14" }}>
                    {h.image && <img src={h.image} alt={h.title} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                  </div>
                  <div style={{ padding: "10px 12px" }}>
                    <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{h.title}</p>
                    <p style={{ margin: "3px 0 0", fontSize: "11px", color: "var(--accent)" }}>Episode {h.episode}{h.totalEpisodes ? ` / ${h.totalEpisodes}` : ""}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <LatestEpisodes />

        <h2 style={{ fontSize: "12px", fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "#64748b", margin: "8px 0 16px" }}>Browse by category</h2>
        {categories.map((def) => <CollectionRow key={def.id} def={def} />)}

        <h2 style={{ fontSize: "12px", fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "#64748b", margin: "26px 0 16px" }}>Browse by genre</h2>
        {genres.map((def) => <CollectionRow key={def.id} def={def} />)}
      </main>
    </div>
  );
}
