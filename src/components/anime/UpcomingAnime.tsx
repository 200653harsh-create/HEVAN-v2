"use client";

import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React from "react";
import Link from "next/link";
import { Sparkles, AlertCircle, RotateCcw } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { getUpcomingAnimeResilient } from "@/lib/animeSource";
import { useHoverPoster } from "@/context/HoverPosterContext";
import { Anime } from "@/types/anime";

export default function UpcomingAnime() {
  const { setHoverImage } = useHoverPoster();
  const { mature } = useSiteSettings();

  const { data: upcoming, loading, error, retry } = useFetchWithTimeout<Anime[]>({
    fetcher: () => getUpcomingAnimeResilient(mature),
    fallback: [],
    errorMessage: "Upcoming anime unavailable right now.",
    timeoutMs: 6000,
    deps: [mature],
  });

  const visible = useAllowedAnime(upcoming);

  return (
    <section className="glass-panel" style={{ borderRadius: "16px", padding: "20px", marginBottom: "32px", maxWidth: "1000px", margin: "0 auto 32px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: "var(--accent)" }}>
        <Sparkles size={16} /> Coming Soon
      </h2>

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
          : visible.length === 0
          ? <p style={{ fontSize: "12px", color: "#64748b" }}>Nothing listed as upcoming right now.</p>
          : visible.map((a) => (
              <Link
                key={a.mal_id}
                href={`/watch/${a.mal_id}`}
                onMouseEnter={() => setHoverImage(a.images?.webp?.large_image_url || null)}
                onMouseLeave={() => setHoverImage(null)}
                style={{ flex: "0 0 auto", width: "130px", textDecoration: "none" }}
              >
                <div style={{ width: "100%", aspectRatio: "3/4", borderRadius: "10px", overflow: "hidden", background: "#0b0f14" }}>
                  <img src={a.images?.webp?.large_image_url} alt={a.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <p style={{ fontSize: "11px", color: "#fff", margin: "6px 0 0" }} className="line-clamp-2">{a.title}</p>
              </Link>
            ))}
      </div>
    </section>
  );
}
