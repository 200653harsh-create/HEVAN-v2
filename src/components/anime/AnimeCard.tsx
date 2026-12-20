"use client";

import React from "react";
import Link from "next/link";
import { Star, Bookmark, BookmarkCheck, Clock } from "lucide-react";
import { Anime } from "@/types/anime";
import { useHoverPoster } from "@/context/HoverPosterContext";

function AnimeCard({
  anime,
  saved,
  onToggleSave,
}: {
  anime: Anime;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const { setHoverImage } = useHoverPoster();
  const poster = anime.images?.webp?.large_image_url;

  return (
    <div
      className="anime-card"
      onMouseEnter={() => poster && setHoverImage(poster)}
      onMouseLeave={() => setHoverImage(null)}
      style={{ display: "flex", flexDirection: "column", borderRadius: "16px", overflow: "hidden", background: "rgba(13,20,26,0.16)", border: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(10px)" }}
    >
      <button
        onClick={onToggleSave}
        aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
        style={{ position: "absolute", top: "10px", right: "10px", zIndex: 2, background: "rgba(4,5,7,0.6)", border: "1px solid rgba(var(--accent-rgb),0.4)", borderRadius: "999px", padding: "6px", cursor: "pointer", display: "flex" }}
      >
        {saved ? <BookmarkCheck size={14} color="var(--accent)" /> : <Bookmark size={14} color="#94a3b8" />}
      </button>

      <Link href={`/watch/${anime.mal_id}`} style={{ display: "flex", flexDirection: "column", textDecoration: "none" }}>
        <div style={{ position: "relative", width: "100%", aspectRatio: "3/4" }}>
          <img src={anime.images?.webp?.large_image_url} alt={anime.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />

          <div className="anime-card-hover">
            {anime.genres && anime.genres.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginBottom: "8px" }}>
                {anime.genres.slice(0, 3).map((g) => (
                  <span key={g} style={{ fontSize: "9px", fontWeight: "700", color: "var(--accent)", background: "rgba(var(--accent-rgb),0.12)", border: "1px solid rgba(var(--accent-rgb),0.3)", borderRadius: "999px", padding: "2px 8px" }}>
                    {g}
                  </span>
                ))}
              </div>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", fontSize: "10px", color: "#94a3b8" }}>
              {anime.episodes != null && <span>{anime.episodes} eps</span>}
              {anime.duration && (
                <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <Clock size={10} /> {anime.duration}
                </span>
              )}
              {anime.score != null && (
                <span style={{ display: "flex", alignItems: "center", gap: "3px", color: "#f59e0b" }}>
                  <Star size={10} fill="#f59e0b" /> {anime.score.toFixed(1)}
                </span>
              )}
            </div>
            {anime.rating && (
              <p style={{ fontSize: "9px", color: "#64748b", margin: "6px 0 0" }}>{anime.rating}</p>
            )}
          </div>
        </div>
        <div style={{ padding: "12px" }}>
          <h3 style={{ fontSize: "13px", fontWeight: "700", color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {anime.title}
          </h3>
        </div>
      </Link>
    </div>
  );
}

export default React.memo(AnimeCard);
