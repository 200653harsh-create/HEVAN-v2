import { Anime, AnimeEpisode, AnimeRelation, AnimeRecommendation, Genre } from "@/types/anime";
import { JIKAN_BASE } from "@/lib/constants";
import { throttledFetch } from "@/lib/jikanThrottle";

export function mapAnime(raw: any): Anime {
  return {
    mal_id: raw.mal_id,
    title: raw.title_english || raw.title,
    score: raw.score ?? undefined,
    episodes: raw.episodes ?? null,
    synopsis: raw.synopsis ?? undefined,
    status: raw.status ?? undefined,
    images: raw.images || { webp: {} },
    genres: [...(raw.genres || []), ...(raw.explicit_genres || [])].map((g: any) => g.name),
    duration: raw.duration ?? undefined,
    rating: raw.rating ?? undefined,
  };
}

export async function fetchTopAnime(includeAdult = false): Promise<Anime[]> {
  const res = await fetch(`${JIKAN_BASE}/top/anime?limit=18&sfw=${!includeAdult}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

export async function searchAnime(query: string, includeAdult = false): Promise<Anime[]> {
  const res = await fetch(
    `${JIKAN_BASE}/anime?q=${encodeURIComponent(query)}&limit=18&sfw=${!includeAdult}`
  );
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

export async function fetchAnimeById(malId: string): Promise<Anime | null> {
  const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return data.data ? mapAnime(data.data) : null;
}

// "Latest" — most recently started airing/aired titles, as a real proxy
// for "newly added" since Jikan has no literal "date added to MAL" field.
export async function fetchLatestAnime(includeAdult = false): Promise<Anime[]> {
  const res = await fetch(
    `${JIKAN_BASE}/anime?order_by=start_date&sort=desc&limit=18&sfw=${!includeAdult}`
  );
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

export interface DiscoverFilters {
  genres?: number[]; // Jikan genre mal_ids
  status?: "airing" | "complete" | "upcoming";
  type?: "tv" | "movie" | "ova" | "special" | "ona" | "music";
  rating?: "g" | "pg" | "pg13" | "r17" | "r" | "rx";
  minScore?: number;
  orderBy?: "score" | "popularity" | "start_date" | "title";
  sort?: "asc" | "desc";
}

// Full filter search — every param here is a real, documented Jikan
// query parameter, not a fabricated filter.
export async function discoverAnime(filters: DiscoverFilters & { includeAdult?: boolean }): Promise<Anime[]> {
  const params = new URLSearchParams({ limit: "24", sfw: String(!filters.includeAdult) });
  if (filters.genres?.length) params.set("genres", filters.genres.join(","));
  if (filters.status) params.set("status", filters.status);
  if (filters.type) params.set("type", filters.type);
  if (filters.rating) params.set("rating", filters.rating);
  if (filters.minScore) params.set("min_score", String(filters.minScore));
  params.set("order_by", filters.orderBy || "popularity");
  params.set("sort", filters.sort || (filters.orderBy === "score" || filters.orderBy === "start_date" ? "desc" : "asc"));

  const res = await fetch(`${JIKAN_BASE}/anime?${params.toString()}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

// Real genre list (with mal_ids the filter UI needs), not hardcoded guesses.
export async function fetchGenreList(): Promise<Genre[]> {
  const res = await fetch(`${JIKAN_BASE}/genres/anime`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map((g: any) => ({ mal_id: g.mal_id, name: g.name, count: g.count }));
}

export async function fetchUpcomingAnime(includeAdult = false): Promise<Anime[]> {
  const res = await fetch(`${JIKAN_BASE}/seasons/upcoming?limit=24&sfw=${!includeAdult}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

// Real broadcast schedule — one call per day (Jikan's /schedules?filter=
// param). No hardcoded fallback here: unlike a general top-anime list, a
// hardcoded "airs on X day" claim would misrepresent reality once it goes
// stale, so this fails honestly (via the caller's error state) instead.
export async function fetchScheduleForDay(day: string, includeAdult = false): Promise<Anime[]> {
  const res = await fetch(`${JIKAN_BASE}/schedules?filter=${day}&sfw=${!includeAdult}&limit=12`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map(mapAnime);
}

export { DAYS as ANIME_CALENDAR_DAYS };

export async function fetchAnimeEpisodes(malId: string): Promise<AnimeEpisode[]> {
  // Jikan paginates episodes 100 at a time — fetch up to 3 pages (300
  // episodes) which covers the overwhelming majority of shows without
  // making a very long-running show fetch dozens of pages.
  const episodes: AnimeEpisode[] = [];
  for (let page = 1; page <= 3; page++) {
    const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}/episodes?page=${page}`);
    if (!res.ok) break;
    const data = await res.json();
    for (const ep of data.data || []) {
      episodes.push({
        malId: Number(malId),
        number: ep.mal_id,
        title: ep.title || `Episode ${ep.mal_id}`,
        aired: ep.aired,
        filler: ep.filler,
        recap: ep.recap,
      });
    }
    if (!data.pagination?.has_next_page) break;
  }
  return episodes;
}

export async function fetchAnimePictures(malId: string): Promise<string[]> {
  const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}/pictures`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || [])
    .map((p: any) => p.webp?.large_image_url || p.jpg?.large_image_url)
    .filter(Boolean);
}

export async function fetchAnimeRelations(malId: string): Promise<AnimeRelation[]> {
  const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}/relations`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).map((r: any) => ({
    relation: r.relation,
    entries: (r.entry || []).map((e: any) => ({ mal_id: e.mal_id, name: e.name, type: e.type })),
  }));
}

export async function fetchAnimeRecommendations(malId: string): Promise<AnimeRecommendation[]> {
  const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}/recommendations`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return (data.data || []).slice(0, 12).map((r: any) => ({
    mal_id: r.entry.mal_id,
    title: r.entry.title,
    image: r.entry.images?.webp?.large_image_url || r.entry.images?.jpg?.large_image_url || r.entry.images?.webp?.image_url || r.entry.images?.jpg?.image_url || "",
    votes: r.votes,
  }));
}

// Fetches poster+title for each related anime (sequel/prequel/etc), since
// Jikan's /relations endpoint only returns {mal_id, name, type} with no
// image. Runs in parallel with per-entry error isolation — one failed
// lookup (rate limit, missing entry) doesn't drop the rest. Capped since
// a title can have many relations and we don't want to hammer Jikan.
export async function fetchRelationPosters(
  malIds: number[]
): Promise<Record<number, { title: string; image: string }>> {
  const capped = malIds.slice(0, 16);
  const map: Record<number, { title: string; image: string }> = {};
  const BATCH_SIZE = 3; // stays under Jikan's ~3 req/sec limit

  for (let i = 0; i < capped.length; i += BATCH_SIZE) {
    const batch = capped.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (id) => {
        const res = await throttledFetch(`${JIKAN_BASE}/anime/${id}`);
        if (!res.ok) throw new Error("blocked");
        const data = await res.json();
        return {
          id,
          title: data.data?.title as string,
          image: (data.data?.images?.webp?.image_url || data.data?.images?.jpg?.image_url || "") as string,
        };
      })
    );
    for (const r of results) {
      if (r.status === "fulfilled") {
        map[r.value.id] = { title: r.value.title, image: r.value.image };
      }
    }
    if (i + BATCH_SIZE < capped.length) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  return map;
}


// Per-episode thumbnails from MyAnimeList's episode videos (when it has them).
export async function fetchEpisodeThumbsJikan(malId: string): Promise<Record<number, string>> {
  const res = await throttledFetch(`${JIKAN_BASE}/anime/${malId}/videos/episodes`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  const out: Record<number, string> = {};
  for (const e of data.data || []) {
    const n = Number(e.mal_id ?? String(e.episode || "").match(/\d+/)?.[0]);
    const img = e.images?.jpg?.image_url;
    if (n && img && !out[n]) out[n] = img;
  }
  return out;
}
