"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, AlertCircle, RotateCcw } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { Manga } from "@/types/manga";

async function fetchRecent(): Promise<Manga[]> {
  const res = await fetch("/api/manga?type=recent");
  if (!res.ok) throw new Error("MangaDex unavailable");
  const json = await res.json();
  return json.data || [];
}

export default function MangaRecentUpdates() {
  const { data: manga, loading, error, retry } = useFetchWithTimeout<Manga[]>({
    fetcher: fetchRecent,
    fallback: [],
    errorMessage: "Recently updated manga unavailable right now.",
    timeoutMs: 6000,
  });

  return (
    <section className="glass-panel" style={{ borderRadius: "16px", padding: "20px", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px", color: "#f59e0b" }}>
        <BookOpen size={16} /> Recently Updated Manga
      </h2>
      <p style={{ fontSize: "10px", color: "#475569", marginTop: "-10px", marginBottom: "14px" }}>
        Manga doesn&apos;t have a broadcast schedule like TV anime — this shows what actually just got a new chapter instead.
      </p>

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
          : manga.length === 0
          ? <p style={{ fontSize: "12px", color: "#64748b" }}>Nothing to show right now.</p>
          : manga.map((m) => (
              <Link key={m.id} href={`/manga/${m.id}`} style={{ flex: "0 0 auto", width: "110px", textDecoration: "none" }}>
                <div style={{ width: "100%", aspectRatio: "3/4", borderRadius: "10px", overflow: "hidden", background: "#0b0f14" }}>
                  {m.coverUrl && <img src={m.coverUrl} alt={m.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                </div>
                <p style={{ fontSize: "11px", color: "#fff", marginTop: "6px" }} className="line-clamp-2">{m.title}</p>
              </Link>
            ))}
      </div>
    </section>
  );
}
