"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { useHoverPoster } from "@/context/HoverPosterContext";
import { Anime } from "@/types/anime";

const AUTO_ADVANCE_MS = 5500;

// Each slide = a wide backdrop (AniList banner when available, otherwise
// the poster blurred) with the poster shown crisp at its natural size.
// Stretching a small portrait poster across the full width is what made
// the old carousel look low-resolution.
export default function CircularCarousel({ items }: { items: Anime[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { setHoverImage } = useHoverPoster();

  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), AUTO_ADVANCE_MS);
    return () => clearInterval(t);
  }, [paused, items.length]);

  if (items.length === 0) return null;
  const goTo = (i: number) => setIndex(((i % items.length) + items.length) % items.length);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); setHoverImage(null); }}
      className="glass-panel"
      style={{ borderRadius: "22px", overflow: "hidden", position: "relative", marginBottom: "26px", height: "clamp(330px, 40vw, 440px)" }}
    >
      {items.map((anime, i) => {
        const poster = anime.images?.webp?.large_image_url || anime.images?.webp?.image_url || "";
        const active = i === index;
        return (
          <div key={anime.mal_id} style={{ position: "absolute", inset: 0, opacity: active ? 1 : 0, transition: "opacity 0.7s ease", pointerEvents: active ? "auto" : "none" }}>
            <img
              src={anime.banner || poster}
              alt=""
              aria-hidden
              decoding="async"
              loading={i === 0 ? "eager" : "lazy"}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: anime.banner ? "brightness(0.6)" : "blur(26px) brightness(0.5) saturate(1.3)", transform: anime.banner ? "none" : "scale(1.25)" }}
            />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(4,5,7,0.85) 0%, rgba(4,5,7,0.45) 55%, rgba(4,5,7,0.2) 100%)" }} />

            <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", gap: "clamp(16px, 3vw, 40px)", padding: "0 clamp(18px, 4vw, 56px)" }}>
              <Link href={`/watch/${anime.mal_id}`} onMouseEnter={() => poster && setHoverImage(poster)} style={{ flex: "0 0 auto", lineHeight: 0 }}>
                <img
                  src={poster}
                  alt={anime.title}
                  decoding="async"
                  loading={i === 0 ? "eager" : "lazy"}
                  style={{ height: "clamp(210px, 28vw, 320px)", width: "auto", aspectRatio: "2/3", objectFit: "cover", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.18)", boxShadow: "0 18px 50px rgba(0,0,0,0.6), 0 0 30px rgba(var(--accent-rgb),0.25)" }}
                />
              </Link>
              <div style={{ minWidth: 0, maxWidth: "620px" }}>
                <div style={{ fontSize: "10px", fontWeight: 900, letterSpacing: "0.14em", color: "var(--accent)", marginBottom: "8px" }}>#{i + 1} TRENDING</div>
                <h3 style={{ fontSize: "clamp(20px, 3.2vw, 34px)", fontWeight: 900, color: "#fff", margin: "0 0 10px", lineHeight: 1.15 }} className="line-clamp-2">{anime.title}</h3>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "12px", fontSize: "12px", color: "#cbd5e1" }}>
                  {anime.score != null && <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#fbbf24", fontWeight: 800 }}><Star size={13} fill="#fbbf24" /> {anime.score.toFixed(1)}</span>}
                  {anime.episodes != null && <span>{anime.episodes} eps</span>}
                  {anime.status && <span>{anime.status.replace(/_/g, " ").toLowerCase()}</span>}
                  {anime.genres?.slice(0, 3).map((g) => (
                    <span key={g} style={{ fontSize: "10px", fontWeight: 700, color: "var(--accent)", background: "rgba(var(--accent-rgb),0.14)", border: "1px solid rgba(var(--accent-rgb),0.35)", borderRadius: "999px", padding: "3px 10px" }}>{g}</span>
                  ))}
                </div>
                {anime.synopsis && <p className="line-clamp-3 z-hide-sm" style={{ fontSize: "13px", lineHeight: 1.55, color: "#cbd5e1", margin: "0 0 16px", maxWidth: "560px" }}>{anime.synopsis}</p>}
                <Link href={`/watch/${anime.mal_id}`} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "11px 26px", borderRadius: "999px", background: "var(--accent-dark)", color: "#fff", fontWeight: 800, fontSize: "12px", textTransform: "uppercase", textDecoration: "none", boxShadow: "0 8px 26px rgba(var(--accent-dark-rgb),0.5)" }}>
                  <Play size={14} fill="#fff" /> Watch now
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      <button onClick={() => goTo(index - 1)} aria-label="Previous slide" style={arrow("left")}><ChevronLeft size={20} /></button>
      <button onClick={() => goTo(index + 1)} aria-label="Next slide" style={arrow("right")}><ChevronRight size={20} /></button>
      <div style={{ position: "absolute", bottom: "16px", right: "24px", display: "flex", gap: "6px" }}>
        {items.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} aria-label={`Go to slide ${i + 1}`} style={{ width: i === index ? "22px" : "8px", height: "8px", borderRadius: "999px", background: i === index ? "var(--accent)" : "rgba(255,255,255,0.4)", border: "none", cursor: "pointer", transition: "width 0.3s ease" }} />
        ))}
      </div>
    </section>
  );
}

const arrow = (side: "left" | "right"): React.CSSProperties => ({
  position: "absolute", top: "50%", transform: "translateY(-50%)", [side]: "12px", background: "rgba(4,5,7,0.55)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: "999px", padding: "8px", color: "#fff", cursor: "pointer", display: "flex",
});
