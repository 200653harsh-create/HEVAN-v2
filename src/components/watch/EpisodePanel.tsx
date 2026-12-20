"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Languages, SkipBack, SkipForward } from "lucide-react";
import { AnimeEpisode, AnimeRecommendation, AnimeRelation } from "@/types/anime";
import { AiringInfo } from "@/lib/anilist";
import { useHoverPoster } from "@/context/HoverPosterContext";

const WINDOW = 40;
const WATCHED_AFTER_SECONDS = 240; // 4 min of tracked player time counts as watched

type Tab = "more" | "related" | "episodes";

export function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${sec % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function formatAir(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function countdown(unixSeconds: number, now: number): string {
  const diff = unixSeconds * 1000 - now;
  if (diff <= 0) return "airing now";
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff % 86_400_000) / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  return d > 0 ? `in ${d}d ${h}h` : h > 0 ? `in ${h}h ${m}m` : `in ${m}m`;
}

interface Props {
  malId: string;
  title: string;
  poster: string;
  episode: number;
  airedCount: number;
  episodes: AnimeEpisode[];
  watched: Record<number, number>;
  currentSeconds: number;
  airing: AiringInfo | null;
  relations: AnimeRelation[];
  relationPosters: Record<number, { title: string; image: string }>;
  relationsLoading: boolean;
  relationsError: string | null;
  retryRelations: () => void;
  thumbs: Record<number, string>;
  recommendations: AnimeRecommendation[];
  recsLoading: boolean;
  recsError: string | null;
  retryRecs: () => void;
  onSelectEpisode: (n: number) => void;
}

export default function EpisodePanel(p: Props) {
  const { setHoverImage } = useHoverPoster();
  const [tab, setTab] = useState<Tab>("episodes");
  const [windowPage, setWindowPage] = useState(0);
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Keep the dash window on whichever episode is playing.
  useEffect(() => {
    if (p.airedCount > 0) setWindowPage(Math.floor((Math.min(p.episode, p.airedCount) - 1) / WINDOW));
  }, [p.episode, p.airedCount]);

  const titleByEp = useMemo(() => {
    const m: Record<number, AnimeEpisode> = {};
    p.episodes.forEach((e) => (m[e.number] = e));
    return m;
  }, [p.episodes]);

  const isWatched = (n: number) => (p.watched[n] ?? 0) >= WATCHED_AFTER_SECONDS || (n === p.episode && p.currentSeconds >= WATCHED_AFTER_SECONDS);
  const watchedCount = Array.from({ length: p.airedCount }, (_, i) => i + 1).filter(isWatched).length;
  const percent = p.airedCount ? Math.round((watchedCount / p.airedCount) * 100) : 0;

  const totalWindows = Math.max(1, Math.ceil(p.airedCount / WINDOW));
  const start = windowPage * WINDOW + 1;
  const end = Math.min(p.airedCount, start + WINDOW - 1);
  const windowEpisodes = p.airedCount ? Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i) : [];

  const currentName = titleByEp[p.episode]?.title || `Episode ${p.episode}`;
  const nextEp = p.episode + 1;
  const nextAired = nextEp <= p.airedCount;
  const nextMeta = titleByEp[nextEp];

  // Seasons = direct prequel/sequel links from MyAnimeList relations.
  const prequels = p.relations.filter((r) => r.relation === "Prequel").flatMap((r) => r.entries.filter((e) => e.type === "anime"));
  const sequels = p.relations.filter((r) => r.relation === "Sequel").flatMap((r) => r.entries.filter((e) => e.type === "anime"));
  const seasonLabel = p.airing?.season && p.airing?.seasonYear ? `${p.airing.season[0]}${p.airing.season.slice(1).toLowerCase()} ${p.airing.seasonYear}` : "This season";

  const btn = (disabled: boolean): React.CSSProperties => ({
    flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px 12px", borderRadius: "10px",
    fontSize: "12px", fontWeight: 800, cursor: disabled ? "not-allowed" : "pointer",
    background: disabled ? "rgba(255,255,255,0.04)" : "rgba(var(--accent-rgb),0.16)",
    border: `1px solid ${disabled ? "rgba(255,255,255,0.08)" : "rgba(var(--accent-rgb),0.45)"}`,
    color: disabled ? "#475569" : "var(--accent)",
  });

  return (
    <aside className="glass-panel" style={{ borderRadius: "18px", padding: "16px", position: "sticky", top: "76px", display: "flex", flexDirection: "column", gap: "14px", maxHeight: "calc(100vh - 100px)" }}>
      {/* Season button */}
      <div style={{ position: "relative" }}>
        <button onClick={() => setSeasonOpen((o) => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 12px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>
          <span>Season: <span style={{ color: "var(--accent)" }}>{seasonLabel}</span></span>
          <ChevronDown size={14} />
        </button>
        {seasonOpen && (
          <div className="glass-panel-teal" style={{ position: "absolute", top: "110%", left: 0, right: 0, zIndex: 20, borderRadius: "12px", padding: "6px", maxHeight: "240px", overflowY: "auto" }}>
            {prequels.map((e) => (
              <Link key={e.mal_id} href={`/watch/${e.mal_id}`} style={seasonItem}>◀ Prequel · {p.relationPosters[e.mal_id]?.title || e.name}</Link>
            ))}
            <div style={{ ...seasonItem, color: "var(--accent)", cursor: "default", background: "rgba(var(--accent-rgb),0.12)" }}>● {p.title || "Current"}</div>
            {sequels.map((e) => (
              <Link key={e.mal_id} href={`/watch/${e.mal_id}`} style={seasonItem}>Sequel ▶ · {p.relationPosters[e.mal_id]?.title || e.name}</Link>
            ))}
            {prequels.length + sequels.length === 0 && <div style={{ ...seasonItem, color: "#64748b", cursor: "default" }}>No other seasons linked on MyAnimeList</div>}
          </div>
        )}
      </div>

      {/* Episode name above the progress bar */}
      <div>
        <div style={{ fontSize: "10px", fontWeight: 900, letterSpacing: "0.08em", color: "var(--accent)", textTransform: "uppercase" }}>
          Episode {p.episode}{p.airedCount ? ` of ${p.airedCount} aired` : ""}
        </div>
        <div style={{ fontSize: "14px", fontWeight: 800, color: "#fff", margin: "3px 0 8px", lineHeight: 1.3 }} className="line-clamp-2">{currentName}</div>
        <div style={{ height: "6px", borderRadius: "999px", background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
          <div style={{ width: `${percent}%`, height: "100%", background: "linear-gradient(90deg, var(--accent-dark), var(--accent))", transition: "width 0.4s ease" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#64748b", marginTop: "5px" }}>
          <span>{watchedCount}/{p.airedCount || 0} watched ({percent}%)</span>
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}><Clock size={10} /> {formatDuration(p.currentSeconds)} on this episode</span>
        </div>
      </div>

      {/* Dashed episode progress — only aired episodes; click to play */}
      {p.airedCount === 0 ? (
        <div style={{ fontSize: "12px", color: "#94a3b8" }}>No episodes have aired yet.{p.airing?.nextAiringAt ? ` Episode ${p.airing.nextEpisode} airs ${formatAir(p.airing.nextAiringAt)}.` : ""}</div>
      ) : (
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
            {windowEpisodes.map((n) => (
              <button key={n} className={`z-dash${n === p.episode ? " current" : isWatched(n) ? " watched" : ""}`} title={`Ep ${n} — ${titleByEp[n]?.title || ""}`} aria-label={`Play episode ${n}`} onClick={() => p.onSelectEpisode(n)} />
            ))}
          </div>
          {totalWindows > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "8px", fontSize: "10px", color: "#64748b" }}>
              <button onClick={() => setWindowPage((w) => Math.max(0, w - 1))} disabled={windowPage === 0} style={arrow}><ChevronLeft size={14} /></button>
              <span>{start}–{end}</span>
              <button onClick={() => setWindowPage((w) => Math.min(totalWindows - 1, w + 1))} disabled={windowPage >= totalWindows - 1} style={arrow}><ChevronRight size={14} /></button>
            </div>
          )}
        </div>
      )}

      {/* Dedicated previous / next */}
      <div style={{ display: "flex", gap: "8px" }}>
        <button style={btn(p.episode <= 1)} disabled={p.episode <= 1} onClick={() => p.onSelectEpisode(p.episode - 1)}><SkipBack size={14} /> Previous</button>
        <button style={btn(!nextAired)} disabled={!nextAired} onClick={() => p.onSelectEpisode(nextEp)}>Next <SkipForward size={14} /></button>
      </div>

      {/* Next-episode availability */}
      <div style={{ borderRadius: "12px", padding: "10px 12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", fontSize: "11px", color: "#94a3b8", display: "flex", flexDirection: "column", gap: "5px" }}>
        {nextAired ? (
          <>
            <div style={{ color: "#fff", fontWeight: 800 }}>Next: Episode {nextEp}{nextMeta?.title ? ` — ${nextMeta.title}` : ""}</div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px", color: "var(--accent)" }}><Check size={12} /> Available now{nextMeta?.aired ? ` · aired ${new Date(nextMeta.aired).toLocaleDateString()}` : ""}</div>
          </>
        ) : p.airing?.nextAiringAt && p.airing.nextEpisode === nextEp ? (
          <>
            <div style={{ color: "#fff", fontWeight: 800 }}>Next: Episode {nextEp}</div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px", color: "#fbbf24" }}><CalendarClock size={12} /> Airs {formatAir(p.airing.nextAiringAt)} ({countdown(p.airing.nextAiringAt, now)})</div>
          </>
        ) : p.airing?.status === "FINISHED" ? (
          <div style={{ color: "#fff", fontWeight: 800 }}>Series complete — no more episodes.</div>
        ) : (
          <div style={{ color: "#fff", fontWeight: 800 }}>Next episode date not announced yet.</div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
          <Languages size={12} /> Sub (JP) · Dub (EN) — dub availability depends on the server
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "6px" }}>
        {([["more", "More like this"], ["related", "Related"], ["episodes", "Episodes"]] as [Tab, string][]).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: "8px 6px", borderRadius: "10px", fontSize: "11px", fontWeight: 800, cursor: "pointer", background: tab === id ? "var(--accent-dark)" : "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: tab === id ? "#fff" : "#94a3b8" }}>{label}</button>
        ))}
      </div>

      <div style={{ overflowY: "auto", minHeight: "140px", display: "flex", flexDirection: "column", gap: "8px" }}>
        {tab === "episodes" && (windowEpisodes.length === 0 ? <Empty>No aired episodes to list yet.</Empty> : windowEpisodes.map((n) => (
          <button key={n} onClick={() => p.onSelectEpisode(n)} onMouseEnter={() => p.poster && setHoverImage(p.poster)} onMouseLeave={() => setHoverImage(null)} style={{ display: "flex", alignItems: "center", gap: "10px", textAlign: "left", padding: "7px", borderRadius: "10px", cursor: "pointer", background: n === p.episode ? "rgba(var(--accent-rgb),0.15)" : "transparent", border: `1px solid ${n === p.episode ? "rgba(var(--accent-rgb),0.45)" : "transparent"}` }}>
            <div style={{ position: "relative", flex: "0 0 auto", width: p.thumbs[n] ? "96px" : "44px", aspectRatio: p.thumbs[n] ? "16/9" : "3/4", borderRadius: "6px", overflow: "hidden", background: "#0b0f14" }}>
              {(p.thumbs[n] || p.poster) && <img src={p.thumbs[n] || p.poster} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              {p.thumbs[n] && <span style={{ position: "absolute", left: 4, bottom: 3, fontSize: "9px", fontWeight: 900, color: "#fff", textShadow: "0 1px 3px #000" }}>EP {n}</span>}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: "11px", fontWeight: 900, color: n === p.episode ? "var(--accent)" : "#cbd5e1" }}>Episode {n}</div>
              <div style={{ fontSize: "10px", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleByEp[n]?.title || "—"}</div>
              {titleByEp[n]?.aired && <div style={{ fontSize: "9px", color: "#475569" }}>{new Date(titleByEp[n].aired as string).toLocaleDateString()}{titleByEp[n]?.filler ? " · filler" : ""}</div>}
            </div>
            {isWatched(n) && <Check size={14} color="var(--accent)" />}
          </button>
        )))}

        {tab === "related" && (p.relationsLoading ? <Empty>Loading related titles…</Empty> : p.relationsError ? <Empty>{p.relationsError} <button onClick={p.retryRelations} style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800 }}>Retry</button></Empty> : p.relations.length === 0 ? <Empty>No related titles listed for this one.</Empty> : p.relations.map((rel) => (
          <div key={rel.relation}>
            <div style={{ fontSize: "10px", fontWeight: 900, color: "#fbbf24", textTransform: "uppercase", margin: "4px 0 6px" }}>{rel.relation}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
              {rel.entries.map((e) => e.type === "anime" ? (
                <Link key={e.mal_id} href={`/watch/${e.mal_id}`} onMouseEnter={() => p.relationPosters[e.mal_id]?.image && setHoverImage(p.relationPosters[e.mal_id].image)} onMouseLeave={() => setHoverImage(null)} style={{ textDecoration: "none" }}>
                  <div style={{ aspectRatio: "3/4", borderRadius: "8px", overflow: "hidden", background: "#0b0f14" }}>
                    {p.relationPosters[e.mal_id]?.image && <img src={p.relationPosters[e.mal_id].image} alt={e.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                  </div>
                  <div style={{ fontSize: "10px", color: "#fff", marginTop: "4px" }} className="line-clamp-2">{p.relationPosters[e.mal_id]?.title || e.name}</div>
                </Link>
              ) : (
                <div key={e.mal_id} style={{ fontSize: "10px", color: "#64748b", gridColumn: "1/-1" }}>{e.name} ({e.type})</div>
              ))}
            </div>
          </div>
        )))}

        {tab === "more" && (p.recsLoading ? <Empty>Loading recommendations…</Empty> : p.recsError ? (
          <Empty>{p.recsError} <button onClick={p.retryRecs} style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800 }}>Retry</button></Empty>
        ) : p.recommendations.length === 0 ? <Empty>No user recommendations yet.</Empty> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
            {p.recommendations.map((r) => (
              <Link key={r.mal_id} href={`/watch/${r.mal_id}`} onMouseEnter={() => r.image && setHoverImage(r.image)} onMouseLeave={() => setHoverImage(null)} style={{ textDecoration: "none" }}>
                <div style={{ aspectRatio: "3/4", borderRadius: "8px", overflow: "hidden", background: "#0b0f14" }}>
                  {r.image && <img src={r.image} alt={r.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                </div>
                <div style={{ fontSize: "10px", color: "#fff", marginTop: "4px" }} className="line-clamp-2">{r.title}</div>
                <div style={{ fontSize: "9px", color: "#64748b" }}>{r.votes} votes</div>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </aside>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: "12px", color: "#64748b", margin: "8px 2px" }}>{children}</p>;
}

const seasonItem: React.CSSProperties = { display: "block", padding: "8px 10px", borderRadius: "8px", fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textDecoration: "none" };
const arrow: React.CSSProperties = { background: "none", border: "none", color: "var(--accent)", cursor: "pointer", padding: 0, display: "flex" };
