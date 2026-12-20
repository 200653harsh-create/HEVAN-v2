"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import EpisodePanel from "@/components/watch/EpisodePanel";
import { AlertTriangle, ArrowLeft, ExternalLink, Gauge, Loader2, RefreshCw } from "lucide-react";
import { fetchAnimeByIdResilient } from "@/lib/animeSource";
import { AiringInfo, RelationBundle, fetchAiringInfoAniList, fetchAniListIdFromMal } from "@/lib/anilist";
import { getRecommendationsResilient, getRelationsResilient } from "@/lib/animeSource";
import PlayerFilters, { SharpenDefs, filterCss } from "@/components/watch/PlayerFilters";
import { fetchAnimeEpisodes, fetchAnimePictures, fetchEpisodeThumbsJikan } from "@/lib/jikan";
import { AnimeEpisode, AnimeRecommendation, AnimeRelation, StreamServer } from "@/types/anime";
import { useAnime } from "@/context/AnimeContext";
import { useSettings } from "@/context/SettingsContext";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { useEpisodeTimer } from "@/hooks/useEpisodeTimer";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { isExplicit, isMature } from "@/lib/mature";

// Real round-trip time from the visitor's own browser to a server. no-cors
// lets us time cross-origin hosts without needing their cooperation.
async function measureLatency(url: string): Promise<number | null> {
  try {
    const start = performance.now();
    await fetch(url, { mode: "no-cors", cache: "no-store" });
    return Math.round(performance.now() - start);
  } catch {
    return null;
  }
}

function latencyColor(ms: number | null) {
  if (ms == null) return "#ef4444";
  if (ms < 400) return "var(--accent)";
  if (ms < 900) return "#f59e0b";
  return "#ef4444";
}

const EMPTY_BUNDLE: RelationBundle = { relations: [], posters: {} };

type PaheStatus = "idle" | "loading" | "found" | "no_search_results" | "no_mal_match" | "episode_not_found" | "error";

export default function WatchPage() {
  const params = useParams();
  const id = params?.id as string;
  const { recordProgress, getProgress } = useAnime();
  const { settings } = useSettings();

  const [episode, setEpisode] = useState(1);
  const [audio, setAudio] = useState<"sub" | "dub">(settings.defaultAudio);
  const [servers, setServers] = useState<StreamServer[]>([]);
  // Servers the site admin has switched off for everyone (null until known).
  const [siteDisabled, setSiteDisabled] = useState<string[] | null>(null);
  const isServerEnabled = useCallback((name: string) => !(siteDisabled ?? []).includes(name), [siteDisabled]);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [totalEpisodes, setTotalEpisodes] = useState<number | null>(null);
  const [metaLoaded, setMetaLoaded] = useState(false);
  const [meta, setMeta] = useState<{ rating?: string; genres?: string[] } | null>(null);
  const { mature } = useSiteSettings();
  const [anilistId, setAnilistId] = useState<number | null>(null);
  const [airing, setAiring] = useState<AiringInfo | null>(null);
  const [animepahe, setAnimepahe] = useState<{ embedUrl: string; qualities: { quality: string; audio: string }[]; matchedTitle: string } | null>(null);
  const [paheStatus, setPaheStatus] = useState<PaheStatus>("idle");
  const [ping, setPing] = useState<Record<string, number | null>>({});
  const [testing, setTesting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  // Resume where the viewer left off, then let ?ep= (e.g. from "Latest
  // Episodes") override it.
  useEffect(() => {
    if (!id) return;
    const saved = getProgress(Number(id));
    if (saved) setEpisode(saved.episode);
    const ep = Number(new URLSearchParams(window.location.search).get("ep"));
    if (ep > 0) setEpisode(ep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => setAudio(settings.defaultAudio), [settings.defaultAudio]);

  // Metadata (title, poster, episode count) with Jikan -> AniList fallback.
  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        const anime = await Promise.race([
          fetchAnimeByIdResilient(id),
          new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Timeout")), 6000)),
        ]);
        if (active && anime) {
          setTitle(anime.title);
          setImage(anime.images?.webp?.large_image_url || "");
          setTotalEpisodes(anime.episodes ?? null);
          setMeta({ rating: anime.rating, genres: anime.genres });
        }
      } catch {
        /* metadata is best-effort */
      } finally {
        if (active) setMetaLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [id]);

  // AniList id (for AniList-keyed servers) + airing state (aired episodes,
  // next air date). Re-checks right after the next episode airs so new
  // episodes appear without a manual refresh.
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      const info = await fetchAiringInfoAniList(id);
      if (!active) return;
      setAiring(info);
      if (info?.nextAiringAt) {
        const wait = info.nextAiringAt * 1000 - Date.now() + 60_000;
        if (wait > 0 && wait < 24 * 3_600_000) timer = setTimeout(load, wait);
      }
    };
    fetchAniListIdFromMal(id).then((v) => active && setAnilistId(v));
    load();
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [id]);

  // AnimePahe: title search, MAL-id-confirmed, resolved server-side.
  useEffect(() => {
    if (!id || !title || siteDisabled === null || !isServerEnabled("AnimePahe")) {
      setAnimepahe(null);
      setPaheStatus("idle");
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    setPaheStatus("loading");
    fetch(`/api/animepahe?malId=${id}&title=${encodeURIComponent(title)}&ep=${episode}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const result = d.result;
        if (result?.status === "found") { setAnimepahe(result.data); setPaheStatus("found"); }
        else { setAnimepahe(null); setPaheStatus(result?.status === "upstream_error" ? "error" : result?.status || "no_search_results"); }
      })
      .catch(() => { if (active) { setAnimepahe(null); setPaheStatus("error"); } })
      .finally(() => clearTimeout(timer));
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [id, title, episode, isServerEnabled, siteDisabled]);

  // Server list for this episode/audio.
  useEffect(() => {
    if (!id) return;
    setServers([]);
    setPing({});
    fetch(`/api/stream?id=${id}&ep=${episode}&audio=${audio}${anilistId ? `&anilistId=${anilistId}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        setServers(d.servers || []);
        setSiteDisabled(Array.isArray(d.disabled) ? d.disabled : []);
      })
      .catch(() => {
        setServers([]);
        setSiteDisabled([]);
      });
  }, [id, episode, audio, anilistId]);

  const allServers: StreamServer[] = useMemo(
    () => (animepahe ? [...servers, { name: "AnimePahe", url: animepahe.embedUrl }] : servers),
    [servers, animepahe]
  );
  const visibleServers = useMemo(() => allServers.filter((s) => isServerEnabled(s.name)), [allServers, isServerEnabled]);
  const activeServer = visibleServers.find((s) => s.name === activeName) ?? visibleServers[0];

  // iframe load / "slow or blocked" hint
  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    if (!activeServer) return;
    const t = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(t);
  }, [activeServer?.url, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Jikan-backed extras
  const { data: episodeList } = useFetchWithTimeout<AnimeEpisode[]>({ fetcher: () => (id ? fetchAnimeEpisodes(id) : Promise.resolve([])), fallback: [], deps: [id], timeoutMs: 8000 });
  const { data: screenshots, loading: shotsLoading, error: shotsError, retry: retryShots } = useFetchWithTimeout<string[]>({ fetcher: () => (id ? fetchAnimePictures(id) : Promise.resolve([])), fallback: [], errorMessage: "Screenshots unavailable right now.", deps: [id], timeoutMs: 6000 });
  // Related + More-like-this come from AniList first (one call also returns
  // posters), with Jikan as fallback. Timeouts are generous on purpose: the
  // old 6s limit made both tabs come back empty on slower connections.
  const { data: relBundle, loading: relationsLoading, error: relationsError, retry: retryRelations } = useFetchWithTimeout<RelationBundle>({
    fetcher: () => (id ? getRelationsResilient(id, mature) : Promise.resolve(EMPTY_BUNDLE)),
    fallback: EMPTY_BUNDLE,
    errorMessage: "Couldn't load related titles.",
    deps: [id, mature],
    timeoutMs: 26000,
  });
  const relations = relBundle.relations;
  const relationPosters = relBundle.posters;
  const { data: recommendations, loading: recsLoading, error: recsError, retry: retryRecs } = useFetchWithTimeout<AnimeRecommendation[]>({
    fetcher: () => (id ? getRecommendationsResilient(id, mature) : Promise.resolve([])),
    fallback: [],
    errorMessage: "Couldn't load recommendations.",
    deps: [id, mature],
    timeoutMs: 17000,
  });

  // Episode thumbnails: AniList's streaming episodes first, MyAnimeList's
  // episode videos as a supplement. Only shown when a source actually has them.
  const [jikanThumbs, setJikanThumbs] = useState<Record<number, string>>({});
  useEffect(() => {
    if (!id) return;
    let active = true;
    setJikanThumbs({});
    fetchEpisodeThumbsJikan(id).then((t) => active && setJikanThumbs(t)).catch(() => undefined);
    return () => { active = false; };
  }, [id]);
  const thumbs = useMemo(() => ({ ...jikanThumbs, ...(airing?.episodeThumbs || {}) }), [jikanThumbs, airing]);

  // Only episodes that have actually aired.
  const airedCount = useMemo(() => {
    if (airing) {
      if (airing.status === "NOT_YET_RELEASED") return 0;
      if (airing.nextEpisode) return Math.max(0, airing.nextEpisode - 1);
      if (airing.status === "FINISHED" && airing.totalEpisodes) return airing.totalEpisodes;
    }
    const listed = episodeList.length ? Math.max(...episodeList.map((e) => e.number)) : 0;
    return listed || totalEpisodes || Math.max(episode, 1);
  }, [airing, episodeList, totalEpisodes, episode]);

  useEffect(() => {
    if (airing && airedCount > 0 && episode > airedCount) setEpisode(airedCount);
  }, [airing, airedCount, episode]);

  const { times, currentSeconds } = useEpisodeTimer(id, episode, !!activeServer);

  useEffect(() => {
    if (!id || !metaLoaded) return;
    recordProgress({ malId: Number(id), title: title || `Anime #${id}`, image, episode, totalEpisodes, updatedAt: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, episode, metaLoaded]);

  const selectEpisode = useCallback((n: number) => setEpisode(Math.max(1, n)), []);

  async function testAll() {
    setTesting(true);
    const out: Record<string, number | null> = {};
    await Promise.all(visibleServers.map(async (s) => { out[s.name] = await measureLatency(s.url); }));
    setPing(out);
    setTesting(false);
  }

  const paheNote: Partial<Record<PaheStatus, string>> = {
    loading: "Checking AnimePahe… (live scrape, up to 15s)",
    no_search_results: "AnimePahe: no titles found for this search.",
    no_mal_match: "AnimePahe: similar titles found but none matched this exact show — skipped rather than risk the wrong one.",
    episode_not_found: `AnimePahe: show matched, but episode ${episode} isn't listed there.`,
    error: "AnimePahe: request failed, timed out or was blocked (its upstream returns 403/503 at times).",
  };

  const chip = (active: boolean): React.CSSProperties => ({
    display: "flex", alignItems: "center", gap: "7px", padding: "8px 14px", borderRadius: "10px", fontSize: "12px", fontWeight: 700, cursor: "pointer",
    background: active ? "var(--accent-dark)" : "rgba(255,255,255,0.06)", color: "#fff", border: `1px solid ${active ? "var(--accent)" : "rgba(255,255,255,0.08)"}`,
  });

  const blocked: "explicit" | "mature" | null = !meta || mature ? null : isExplicit(meta) ? "explicit" : isMature(meta) ? "mature" : null;
  if (blocked) {
    return (
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
        <Navbar />
        <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
          <div className="glass-panel-teal" style={{ maxWidth: "440px", borderRadius: "20px", padding: "30px", textAlign: "center" }}>
            <h1 style={{ fontSize: "18px", fontWeight: 900, margin: "0 0 10px" }}>{title || "This title"} isn&apos;t available</h1>
            <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: 1.6, margin: "0 0 18px" }}>
              {blocked === "explicit" ? "This title is rated for adults only, and the site admin has adult content switched off." : "This title is age-rated mature, and the site admin has adult content switched off."}
            </p>
            <Link href="/home" style={{ color: "var(--accent)", fontWeight: 800, fontSize: "13px" }}>Back to home</Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <SharpenDefs amount={settings.fx.sharp} />
      <Navbar />
      <main style={{ maxWidth: "1320px", margin: "0 auto", width: "100%", padding: "26px 24px 60px" }}>
        <Link href="/catalog" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#94a3b8", textDecoration: "none", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", marginBottom: "14px" }}>
          <ArrowLeft size={16} /> Back to catalogue
        </Link>
        {title && <h1 style={{ fontSize: "22px", fontWeight: 900, margin: "0 0 14px" }}>{title}</h1>}

        <div className="watch-layout">
          <div style={{ minWidth: 0 }}>
            <div className="glass-panel" style={{ borderRadius: "12px", padding: "9px 14px", display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px", color: "#fbbf24", fontSize: "11px", fontWeight: 700 }}>
              <AlertTriangle size={14} /> Blank player? Pause your ad-blocker / Brave Shields, or switch server.
            </div>

            <div style={{ width: "100%", aspectRatio: "16/9", background: "#05080c", borderRadius: "16px", overflow: "hidden", marginBottom: "14px", position: "relative", boxShadow: "0 12px 50px rgba(0,0,0,0.5)" }}>
              {activeServer ? (
                <iframe
                  key={`${activeServer.url}-${reloadKey}`}
                  src={activeServer.url}
                  title={`${title || "Anime"} — episode ${episode}`}
                  style={{ width: "100%", height: "100%", border: "none", filter: filterCss(settings.fx) }}
                  // No `sandbox` attribute on purpose: several providers detect it
                  // ("sandbox detected") and refuse to play. `origin` referrer lets
                  // providers see which site embeds them (many reply "embedding not
                  // allowed" when the referrer is stripped entirely).
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write"
                  allowFullScreen
                  referrerPolicy="origin"
                  onLoad={() => setLoaded(true)}
                />
              ) : allServers.length > 0 ? (
                <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", color: "#94a3b8", fontSize: "13px" }}>
                  The site admin has switched off every server right now.
                </div>
              ) : (
                <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)", fontSize: "13px" }}>
                  <Loader2 size={16} className="skeleton-pulse" style={{ marginRight: 8 }} /> Connecting…
                </div>
              )}
              {activeServer && slow && !loaded && (
                <div className="glass-panel" style={{ position: "absolute", left: 12, right: 12, bottom: 12, borderRadius: "10px", padding: "8px 12px", fontSize: "11px", color: "#fbbf24" }}>
                  This server is slow or blocking embeds. Try another server, reload, or open it in a new tab.
                </div>
              )}
            </div>

            <PlayerFilters />

            <div className="glass-panel" style={{ borderRadius: "16px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", gap: "6px" }}>
                  {(["sub", "dub"] as const).map((a) => (
                    <button key={a} onClick={() => setAudio(a)} style={{ padding: "7px 18px", borderRadius: "999px", border: "none", fontSize: "11px", fontWeight: 800, textTransform: "uppercase", cursor: "pointer", background: audio === a ? "var(--accent)" : "rgba(255,255,255,0.06)", color: audio === a ? "#040507" : "#94a3b8" }}>
                      {a === "sub" ? "Sub (JP)" : "Dub (EN)"}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button onClick={testAll} disabled={testing || !visibleServers.length} style={chip(false)}>
                    {testing ? <Loader2 size={13} className="skeleton-pulse" /> : <Gauge size={13} />} {testing ? "Testing…" : "Test all"}
                  </button>
                  <button onClick={() => setReloadKey((k) => k + 1)} disabled={!activeServer} style={chip(false)}><RefreshCw size={13} /> Reload</button>
                  {activeServer && (
                    <a href={activeServer.url} target="_blank" rel="noopener noreferrer" style={{ ...chip(false), textDecoration: "none" }}><ExternalLink size={13} /> New tab</a>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {visibleServers.map((s) => {
                  const hasPing = Object.prototype.hasOwnProperty.call(ping, s.name);
                  return (
                    <button key={s.name} onClick={() => setActiveName(s.name)} title={s.name === "AnimePahe" ? "Has its own built-in Sub/Dub switcher" : s.audioNote} style={chip(activeServer?.name === s.name)}>
                      {s.name}
                      {s.name === "AnimePahe" && <span style={{ fontSize: "9px", opacity: 0.7 }}>(own sub/dub)</span>}
                      {s.audioNote && <span style={{ fontSize: "9px", opacity: 0.7 }}>({s.audioNote})</span>}
                      {hasPing && <span style={{ fontSize: "10px", fontWeight: 900, color: latencyColor(ping[s.name]) }}>{ping[s.name] != null ? `${ping[s.name]}ms` : "unreachable"}</span>}
                    </button>
                  );
                })}
              </div>

              {animepahe && activeServer?.name === "AnimePahe" && (
                <p style={{ margin: 0, fontSize: "11px", color: "#94a3b8" }}>
                  Verified via AnimePahe: <span style={{ color: "var(--accent)", fontWeight: 700 }}>{animepahe.qualities.map((q) => `${q.quality} ${q.audio === "eng" ? "Dub" : "Sub"}`).join(" · ") || "quality info unavailable"}</span>
                </p>
              )}
              {isServerEnabled("AnimePahe") && paheNote[paheStatus] && <p style={{ margin: 0, fontSize: "10px", color: paheStatus === "error" ? "#fbbf24" : "#64748b" }}>{paheNote[paheStatus]}</p>}
              <p style={{ margin: 0, fontSize: "10px", color: "#475569" }}>
                Some hosts only allow certain websites to embed them (you may see &ldquo;embedding not allowed&rdquo; or a 410). That is enforced on their side — switch server or use New tab. Response times are measured from your own connection.
              </p>
            </div>

            <section style={{ marginTop: "32px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 14px", color: "var(--accent)" }}>Screenshots</h2>
              {shotsError && !shotsLoading && (
                <p style={{ fontSize: "12px", color: "#fbbf24" }}>{shotsError} <button onClick={retryShots} style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", fontWeight: 800 }}>Retry</button></p>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "12px" }}>
                {shotsLoading
                  ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "16/9", borderRadius: "10px" }} />)
                  : screenshots.length === 0
                  ? <p style={{ fontSize: "12px", color: "#64748b", gridColumn: "1/-1" }}>No screenshots available for this title.</p>
                  : screenshots.map((src, i) => <img key={i} src={src} alt={`Screenshot ${i + 1}`} loading="lazy" style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", borderRadius: "10px" }} />)}
              </div>
            </section>
          </div>

          <EpisodePanel
            malId={id}
            title={title}
            poster={image}
            episode={episode}
            airedCount={airedCount}
            episodes={episodeList}
            watched={times}
            currentSeconds={currentSeconds}
            airing={airing}
            relations={relations}
            relationPosters={relationPosters}
            relationsLoading={relationsLoading}
            relationsError={relationsError}
            retryRelations={retryRelations}
            thumbs={thumbs}
            recommendations={recommendations}
            recsLoading={recsLoading}
            recsError={recsError}
            retryRecs={retryRecs}
            onSelectEpisode={selectEpisode}
          />
        </div>
      </main>
    </div>
  );
}
