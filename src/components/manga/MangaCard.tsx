"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useAnime } from "@/context/AnimeContext";
import { useHoverPoster } from "@/context/HoverPosterContext";
import type { Manga } from "@/types/manga";

export default function MangaCard({ manga }: { manga: Manga }) {
  const { isInReadlist, toggleReadlist } = useAnime();
  const { setHoverImage } = useHoverPoster();
  const saved = isInReadlist(manga.id);

  return (
    <div
      onMouseEnter={() => manga.coverUrl && setHoverImage(manga.coverUrl)}
      onMouseLeave={() => setHoverImage(null)}
      className="glass-card"
      style={{ position: "relative", display: "flex", flexDirection: "column", borderRadius: "16px", overflow: "hidden" }}
    >
      <button
        onClick={() => toggleReadlist({ id: manga.id, title: manga.title, coverUrl: manga.coverUrl })}
        aria-label={saved ? "Remove from reading list" : "Add to reading list"}
        style={{ position: "absolute", top: "10px", right: "10px", zIndex: 2, background: "rgba(4,5,7,0.6)", border: "1px solid rgba(245,158,11,0.4)", borderRadius: "999px", padding: "6px", cursor: "pointer", display: "flex" }}
      >
        {saved ? <BookmarkCheck size={14} color="#f59e0b" /> : <Bookmark size={14} color="#94a3b8" />}
      </button>
      <Link href={`/manga/${manga.id}`} style={{ display: "flex", flexDirection: "column", textDecoration: "none" }}>
        <div style={{ width: "100%", aspectRatio: "3/4", background: "#0b0f14" }}>
          {manga.coverUrl && <img src={manga.coverUrl} alt={manga.title} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        </div>
        <div style={{ padding: "12px 14px" }}>
          <h3 style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{manga.title}</h3>
          {manga.status && <span style={{ fontSize: "11px", color: "#f59e0b", textTransform: "uppercase", fontWeight: 700 }}>{manga.status}</span>}
        </div>
      </Link>
    </div>
  );
}
