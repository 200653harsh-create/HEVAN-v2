import { Anime } from "@/types/anime";
import { fetchTopAnime, searchAnime, fetchAnimeById, fetchLatestAnime, discoverAnime, DiscoverFilters, fetchScheduleForDay, fetchUpcomingAnime } from "@/lib/jikan";
import {
  fetchTopAnimeAniList,
  searchAnimeAniList,
  fetchAnimeByMalIdAniList,
  fetchLatestAnimeAniList,
  discoverAnimeAniList,
  fetchScheduleForDayAniList,
  fetchUpcomingAnimeAniList,
} from "@/lib/anilist";

// Jikan proxies MyAnimeList, so if MAL itself is unreachable/down, Jikan
// fails too. AniList is a completely separate database/service, so it
// survives MAL outages. We try Jikan first (it's the primary source and
// matches MAL data exactly), and only fall through to AniList — mapped
// back to MAL ids via idMal — if Jikan doesn't answer in time.
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

const STAGE_TIMEOUT_MS = 2800;

export async function getTopAnimeResilient(includeAdult = false): Promise<Anime[]> {
  try {
    return await withTimeout(fetchTopAnime(includeAdult), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(fetchTopAnimeAniList(includeAdult), STAGE_TIMEOUT_MS);
  }
}

export async function searchAnimeResilient(query: string, includeAdult = false): Promise<Anime[]> {
  try {
    return await withTimeout(searchAnime(query, includeAdult), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(searchAnimeAniList(query, includeAdult), STAGE_TIMEOUT_MS);
  }
}

export async function fetchAnimeByIdResilient(malId: string): Promise<Anime | null> {
  try {
    return await withTimeout(fetchAnimeById(malId), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(fetchAnimeByMalIdAniList(malId), STAGE_TIMEOUT_MS);
  }
}

export async function getLatestAnimeResilient(includeAdult = false): Promise<Anime[]> {
  try {
    return await withTimeout(fetchLatestAnime(includeAdult), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(fetchLatestAnimeAniList(includeAdult), STAGE_TIMEOUT_MS);
  }
}

export async function getScheduleForDayResilient(day: string, includeAdult = false): Promise<Anime[]> {
  try {
    return await withTimeout(fetchScheduleForDay(day, includeAdult), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(fetchScheduleForDayAniList(day, includeAdult), STAGE_TIMEOUT_MS);
  }
}

export async function getUpcomingAnimeResilient(includeAdult = false): Promise<Anime[]> {
  try {
    return await withTimeout(fetchUpcomingAnime(includeAdult), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(fetchUpcomingAnimeAniList(includeAdult), STAGE_TIMEOUT_MS);
  }
}

export async function discoverAnimeResilient(
  filters: DiscoverFilters & { genreNames?: string[]; includeAdult?: boolean }
): Promise<Anime[]> {
  try {
    return await withTimeout(discoverAnime(filters), STAGE_TIMEOUT_MS);
  } catch {
    return await withTimeout(discoverAnimeAniList(filters), STAGE_TIMEOUT_MS);
  }
}

// ── Player panel data: AniList first (one call gives relations + posters /
// recommendations + images), Jikan as the fallback ────────────────────────
import { fetchRelationsAniList, fetchRecommendationsAniList, RelationBundle } from "@/lib/anilist";
import { fetchAnimeRelations, fetchRelationPosters, fetchAnimeRecommendations } from "@/lib/jikan";
import { AnimeRecommendation } from "@/types/anime";

export async function getRelationsResilient(malId: string, includeAdult = false): Promise<RelationBundle> {
  try {
    const bundle = await withTimeout(fetchRelationsAniList(malId, includeAdult), 6000);
    if (bundle.relations.length > 0) return bundle;
  } catch {
    /* fall through to Jikan */
  }
  const relations = await withTimeout(fetchAnimeRelations(malId), 8000);
  const ids = relations.flatMap((r) => r.entries).filter((e) => e.type === "anime").map((e) => e.mal_id);
  const posters = ids.length ? await withTimeout(fetchRelationPosters(ids), 12000).catch(() => ({})) : {};
  return { relations, posters };
}

export async function getRecommendationsResilient(malId: string, includeAdult = false): Promise<AnimeRecommendation[]> {
  try {
    const recs = await withTimeout(fetchRecommendationsAniList(malId, includeAdult), 6000);
    if (recs.length > 0) return recs;
  } catch {
    /* fall through to Jikan */
  }
  return withTimeout(fetchAnimeRecommendations(malId), 9000);
}

// Hero carousel: AniList trending first (it has wide banner art), Jikan after.
export async function getHeroAnimeResilient(includeAdult = false): Promise<Anime[]> {
  let list: Anime[];
  try {
    list = await withTimeout(fetchTopAnimeAniList(includeAdult), 6000);
  } catch {
    list = await getTopAnimeResilient(includeAdult);
  }
  return [...list.filter((a) => a.banner), ...list.filter((a) => !a.banner)].slice(0, 8);
}
