"use client";

import { useAllowedAnime, useSiteSettings } from "@/hooks/useSiteSettings";
import React, { useState } from "react";
import Link from "next/link";
import { CalendarDays, AlertCircle, RotateCcw } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { ANIME_CALENDAR_DAYS } from "@/lib/jikan";
import { getScheduleForDayResilient } from "@/lib/animeSource";
import { Anime } from "@/types/anime";

const DAY_LABELS: Record<string, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
  sunday: "Sun",
};

function todayName() {
  return ANIME_CALENDAR_DAYS[(new Date().getDay() + 6) % 7];
}

export default function AnimeCalendar() {
  const [day, setDay] = useState(todayName());
  const { mature } = useSiteSettings();

  const { data: schedule, loading, error, retry } = useFetchWithTimeout<Anime[]>({
    fetcher: () => getScheduleForDayResilient(day, mature),
    fallback: [],
    errorMessage: "Broadcast schedule unavailable right now.",
    deps: [day, mature],
    timeoutMs: 6000,
  });

  const visible = useAllowedAnime(schedule);

  return (
    <section className="glass-panel" style={{ borderRadius: "16px", padding: "20px", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: "var(--accent)" }}>
        <CalendarDays size={16} /> Anime Calendar
      </h2>

      <div style={{ display: "flex", gap: "6px", marginBottom: "16px", flexWrap: "wrap" }}>
        {ANIME_CALENDAR_DAYS.map((d) => (
          <button
            key={d}
            onClick={() => setDay(d)}
            style={{ padding: "6px 14px", borderRadius: "999px", background: day === d ? "var(--accent-dark)" : "rgba(255,255,255,0.05)", color: day === d ? "#fff" : "#94a3b8", border: "none", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
          >
            {DAY_LABELS[d]}
          </button>
        ))}
      </div>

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
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-pulse" style={{ flex: "0 0 auto", width: "110px", aspectRatio: "3/4", borderRadius: "10px", background: "rgba(13,20,26,0.22)" }} />)
          : visible.length === 0
          ? <p style={{ fontSize: "12px", color: "#64748b" }}>Nothing scheduled for this day.</p>
          : visible.map((a) => (
              <Link key={a.mal_id} href={`/watch/${a.mal_id}`} style={{ flex: "0 0 auto", width: "110px", textDecoration: "none" }}>
                <div style={{ width: "100%", aspectRatio: "3/4", borderRadius: "10px", overflow: "hidden", background: "#0b0f14" }}>
                  <img src={a.images?.webp?.large_image_url} alt={a.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <p style={{ fontSize: "11px", color: "#fff", marginTop: "6px" }} className="line-clamp-2">{a.title}</p>
              </Link>
            ))}
      </div>
    </section>
  );
}
