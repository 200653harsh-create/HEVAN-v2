"use client";

import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React, { useState } from "react";
import Link from "next/link";
import { CalendarRange, ChevronLeft, ChevronRight, AlertCircle, RotateCcw } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { fetchAnimeByMonthAniList } from "@/lib/anilist";
import { useHoverPoster } from "@/context/HoverPosterContext";
import { Anime } from "@/types/anime";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function MonthCalendar() {
  const now = new Date();
  const [offset, setOffset] = useState(0); // months from current month
  const { setHoverImage } = useHoverPoster();
  const { mature } = useSiteSettings();

  const targetDate = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth() + 1;

  const { data: titles, loading, error, retry } = useFetchWithTimeout<Anime[]>({
    fetcher: () => fetchAnimeByMonthAniList(year, month, mature),
    fallback: [],
    errorMessage: "Premiere data unavailable right now.",
    deps: [year, month, mature],
    timeoutMs: 6000,
  });

  const visible = useAllowedAnime(titles);

  return (
    <section className="glass-panel" style={{ borderRadius: "16px", padding: "20px", maxWidth: "1000px", margin: "0 auto 32px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px", color: "var(--accent)" }}>
        <CalendarRange size={16} /> Premiere Calendar
      </h2>
      <p style={{ fontSize: "10px", color: "#475569", marginBottom: "16px" }}>
        Titles whose broadcast start date falls in the selected month.
      </p>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "16px", marginBottom: "16px" }}>
        <button
          onClick={() => setOffset((o) => o - 1)}
          aria-label="Previous month"
          style={{ background: "rgba(255,255,255,0.05)", border: "none", borderRadius: "999px", padding: "8px", color: "var(--accent)", cursor: "pointer" }}
        >
          <ChevronLeft size={16} />
        </button>
        <span style={{ fontSize: "13px", fontWeight: "800", minWidth: "140px", textAlign: "center" }}>
          {MONTH_NAMES[targetDate.getMonth()]} {year}
        </span>
        <button
          onClick={() => setOffset((o) => o + 1)}
          aria-label="Next month"
          style={{ background: "rgba(255,255,255,0.05)", border: "none", borderRadius: "999px", padding: "8px", color: "var(--accent)", cursor: "pointer" }}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {error && !loading && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", color: "#f59e0b", fontSize: "12px", marginBottom: "12px", flexWrap: "wrap" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><AlertCircle size={16} /> {error}</span>
          <button onClick={retry} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 12px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "11px", cursor: "pointer" }}>
            <RotateCcw size={12} /> Retry
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "12px" }}>
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-pulse" style={{ aspectRatio: "3/4", borderRadius: "10px", background: "rgba(13,20,26,0.2)" }} />)
          : visible.length === 0
          ? <p style={{ fontSize: "12px", color: "#64748b", gridColumn: "1/-1", textAlign: "center" }}>No premieres found for this month.</p>
          : visible.map((a) => (
              <Link
                key={a.mal_id}
                href={`/watch/${a.mal_id}`}
                onMouseEnter={() => setHoverImage(a.images?.webp?.large_image_url || null)}
                onMouseLeave={() => setHoverImage(null)}
                style={{ textDecoration: "none" }}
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
