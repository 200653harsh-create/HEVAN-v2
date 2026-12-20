// Central place for anything that used to be a magic string scattered
// across route handlers / components. Keep this the single source of
// truth so swapping a streaming source or timeout value is a one-line edit.

export const THEME = {
  bg: "#040507",
  teal: "#2dd4bf",
  tealDark: "#0d9488",
  amber: "#f59e0b",
  glassBg: "rgba(13, 20, 26, 0.8)",
} as const;

// How long we wait before assuming Jikan/MangaDex is blocked/throttled
// and falling back to the offline cache. Keep between 4-6s per project spec.
export const FETCH_TIMEOUT_MS = 4000;

// In-memory cache TTL for the API route handlers, to avoid re-hitting
// Jikan/MangaDex (and tripping their rate limits) on every request.
export const ROUTE_CACHE_TTL_MS = 90_000;

export const JIKAN_BASE = "https://api.jikan.moe/v4";
export const MANGADEX_BASE = "https://api.mangadex.org";

export type Audio = "sub" | "dub";

interface StreamProvider {
  name: string;
  idType: "mal" | "anilist";
  build: (id: string, ep: string, audio: Audio) => string;
  // Set when a provider doesn't actually offer separate sub/dub tracks —
  // shown in the UI so the audio toggle doesn't silently do nothing.
  audioNote?: string;
}

// MAL-id-keyed providers — resolve directly from the id your catalog
// already has, no extra lookups needed.
export const MAL_STREAM_PROVIDERS: StreamProvider[] = [
  {
    name: "MegaVid",
    idType: "mal",
    build: (id, ep, audio) => `https://megavid.buzz/mal/${id}/${ep}/${audio}`,
  },
  {
    // Known issue: MegaPlay has been observed returning HTTP 410 for
    // embeds from domains it doesn't recognize, even though this URL
    // format matches their own current docs exactly. This looks like a
    // server-side referrer/domain allowlist on their end, not a bug in
    // this app — there's no client-side URL fix for it. Kept in the
    // list since it may still work for you depending on their current
    // enforcement; the "Test All" latency button will show it as
    // unreachable if it's actively blocking your domain.
    name: "MegaPlay",
    idType: "mal",
    build: (id, ep, audio) => `https://megaplay.buzz/stream/mal/${id}/${ep}/${audio}`,
  },
  {
    // Documented MAL-id endpoint: /anime/{malId}/{episode}/{sub|dub}
    name: "VidLink",
    idType: "mal",
    build: (id, ep, audio) => `https://vidlink.pro/anime/${id}/${ep}/${audio}?fallback=true`,
  },
  {
    name: "VidHawk",
    idType: "mal",
    build: (id, ep, audio) => `https://vidhawk.buzz/embed/mal/${id}/${ep}/${audio}?server=flow`,
  },
  {
    // MoStream's own FAQ states its anime audio is currently French-only
    // ("tailored to a French-speaking audience... we plan to add
    // original versions and subtitles in the future"). It does NOT
    // provide separate Japanese-sub/English-dub tracks, so the Sub/Dub
    // toggle has no effect on it — audioNote surfaces that honestly.
    name: "MoStream",
    idType: "mal",
    audioNote: "French audio only",
    build: (id, ep) => `https://mostream.us/anime?mal=${id}&e=${ep}`,
  },
];

// AniList-id-keyed providers — need a separate id resolved from the MAL id
// via lib/anilist.ts before these can be built.
export const ANILIST_STREAM_PROVIDERS: StreamProvider[] = [
  {
    // A 410 here on a specific title/episode usually means that exact
    // combination isn't in VidPlus's catalog yet, not that the service
    // is down — their docs/site were unchanged and still live as of
    // this build. Their own docs note coverage varies per title.
    name: "VidPlus",
    idType: "anilist",
    build: (id, ep, audio) => `https://player.vidplus.to/embed/anime/${id}/${ep}?dub=${audio === "dub"}`,
  },
  {
    name: "AniLink",
    idType: "anilist",
    build: (id, ep, audio) => `https://anilink.cc/watch/${id}/${ep}?variant=${audio}`,
  },
  {
    name: "TryEmbed",
    idType: "anilist",
    build: (id, ep, audio) => `https://tryembed.us.cc/embed/anime/${id}/${ep}/${audio}`,
  },
  {
    // Documented: /anime/{anilistId}/{episode}/{sub|dub}
    name: "VidNest",
    idType: "anilist",
    build: (id, ep, audio) => `https://vidnest.fun/anime/${id}/${ep}/${audio}`,
  },
  {
    // Documented: /e/{anilistId}/{episode}?lang={sub|dub}
    name: "AniEmbed",
    idType: "anilist",
    build: (id, ep, audio) => `https://aniembed.se/e/${id}/${ep}?lang=${audio}`,
  },
  {
    // Documented: /embed/ani/{anilistId}/{episode}?track={sub|dub}
    name: "AnimeEmbed",
    idType: "anilist",
    build: (id, ep, audio) => `https://animeembed.com/embed/ani/${id}/${ep}?track=${audio}`,
  },
  {
    // Documented: /embed/anilist/{anilistId}/{episode} (+ ?dub=1 for dub)
    name: "VidRift",
    idType: "anilist",
    build: (id, ep, audio) => `https://embed.vidrift.net/embed/anilist/${id}/${ep}${audio === "dub" ? "?dub=1" : ""}`,
  },
  {
    // Removed temporarily due to 521 errors (Cloudflare "origin down").
    // Their own embed docs are still live and unchanged — the 521s were
    // a temporary origin outage, not a shutdown. Re-added.
    name: "AniXo",
    idType: "anilist",
    build: (id, ep, audio) => `https://anixo.buzz/embed/ani/${id}/${ep}/${audio === "dub" ? "dub" : "sub"}`,
  },
];

export const WATCHLIST_KEY = "z-anime:watchlist";
export const HISTORY_KEY = "z-anime:history";
export const MANGA_READLIST_KEY = "z-anime:manga-readlist";
export const MANGA_HISTORY_KEY = "z-anime:manga-history";

// Every selectable server, in display order. AnimePahe is resolved
// separately (title search + MAL-id confirmation) but is toggleable too.
export const ALL_SERVER_NAMES: string[] = [
  ...MAL_STREAM_PROVIDERS.map((p) => p.name),
  ...ANILIST_STREAM_PROVIDERS.map((p) => p.name),
  "AnimePahe",
];

export const EPISODE_TIME_PREFIX = "z-anime:ep-time:";
