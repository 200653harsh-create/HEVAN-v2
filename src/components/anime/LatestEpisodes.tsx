"use client";

import React from "react";
import Link from "next/link";
import { Clapperboard, AlertCircle, RotateCcw } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { useInView } from "@/hooks/useInView";
import { fetchRecentlyAiredEpisodesAniList, AiredEpisode } from "@/lib/anilist";
import { useHoverPoster } from "@/context/HoverPosterContext";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { allowAnime } from "@/lib/mature";

function timeAgo(unixSeconds: number): string {
  const diffMs = Date.now() - unixSeconds * 1000;
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function LatestEpisodes() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const { setHoverImage } = useHoverPoster();
  const { mature } = useSiteSettings();

  const { data: episodes, loading, error, retry } = useFetchWithTimeout<AiredEpisode[]>({
    fetcher: () => fetchRecentlyAiredEpisodesAniList(mature),
    fallback: [],
    errorMessage: "Latest episodes unavailable right now.",
    // Only starts fetching once this section is actually about to be
    // scrolled into view, instead of firing the moment the page loads.
    enabled: inView,
    timeoutMs: 8000,
    deps: [mature],
  });

  const visibleEpisodes = episodes.filter((e) => allowAnime({ genres: e.genres, rating: e.rating }, mature));

  return (
    <section ref={ref} className="glass-panel" style={{ borderRadius: "16px", padding: "20px", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px", color: "var(--accent)" }}>
        <Clapperboard size={16} /> Latest Uploaded Episodes
      </h2>
      <p style={{ fontSize: "10px", color: "#475569", marginBottom: "14px" }}>
        No single API tracks every upload — this shows real recently-aired episode data instead.
      </p>

      {!inView ? (
        <div style={{ height: "140px" }} />
      ) : (
        <>
          {error && !loading && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", color: "#f59e0b", fontSize: "12px", marginBottom: "12px", flexWrap: "wrap" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><AlertCircle size={16} /> {error}</span>
              <button onClick={retry} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 12px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "11px", cursor: "pointer" }}>
                <RotateCcw size={12} /> Retry
              </button>
            </div>
          )}

          <div style={{ display: "flex", gap: "14px", overflowX: "auto", paddingBottom: "4px" }}>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-pulse" style={{ flex: "0 0 auto", width: "130px", aspectRatio: "3/4", borderRadius: "10px", background: "rgba(13,20,26,0.2)" }} />)
              : visibleEpisodes.length === 0
              ? <p style={{ fontSize: "12px", color: "#64748b" }}>Nothing recent to show right now.</p>
              : visibleEpisodes.map((ep, i) => (
                  <Link
                    key={`${ep.malId}-${ep.episode}-${i}`}
                    href={`/watch/${ep.malId}?ep=${ep.episode}`}
                    onMouseEnter={() => setHoverImage(ep.image)}
                    onMouseLeave={() => setHoverImage(null)}
                    style={{ flex: "0 0 auto", width: "130px", textDecoration: "none" }}
                  >
                    <div style={{ width: "100%", aspectRatio: "3/4", borderRadius: "10px", overflow: "hidden", background: "#0b0f14" }}>
                      {ep.image && <img src={ep.image} alt={ep.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                    </div>
                    <p style={{ fontSize: "11px", color: "#fff", marginTop: "6px", margin: "6px 0 0" }} className="line-clamp-2">{ep.title}</p>
                    <p style={{ fontSize: "10px", color: "var(--accent)", margin: "2px 0 0" }}>Ep {ep.episode} · {timeAgo(ep.airingAt)}</p>
                  </Link>
                ))}
          </div>
        </>
      )}
    </section>
  );
}
