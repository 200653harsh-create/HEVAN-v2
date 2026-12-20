import type { Anime } from "@/types/anime";
import { JIKAN_BASE } from "@/lib/constants";
import { throttledFetch } from "@/lib/jikanThrottle";
import { MEDIA_FIELDS, gql, mapToAnime } from "@/lib/anilist";
import { mapAnime } from "@/lib/jikan";
import { FilterOption, toAniListFilters } from "@/lib/filters";

export interface DiscoverParams {
  q?: string;
  options?: FilterOption[];
  type?: string; // tv | movie | ova | special | ona | music
  status?: string; // airing | complete | upcoming
  rating?: string; // g | pg | pg13 | r17 | r   (Jikan only)
  minScore?: number; // 0-10
  orderBy?: string; // popularity | score | start_date | title | "" (relevance when searching)
  excludeMature?: boolean;
  includeAdult?: boolean;
}

export interface PageResult {
  items: Anime[];
  hasNext: boolean;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}

async function viaJikan(p: DiscoverParams, page: number, perPage: number): Promise<PageResult> {
  const q = new URLSearchParams({ page: String(page), limit: String(perPage), sfw: String(!p.includeAdult) });
  if (p.q?.trim()) q.set("q", p.q.trim());
  const ids = (p.options || []).map((o) => o.id).filter((id): id is number => id != null);
  if (ids.length) q.set("genres", ids.join(","));
  if (p.type) q.set("type", p.type);
  if (p.status) q.set("status", p.status);
  if (p.rating) q.set("rating", p.rating);
  if (p.minScore) q.set("min_score", String(p.minScore));
  const order = p.orderBy || (p.q?.trim() ? "" : "popularity");
  if (order) {
    q.set("order_by", order);
    q.set("sort", order === "score" || order === "start_date" ? "desc" : "asc"); // popularity is a rank: 1 = best
  }
  const res = await throttledFetch(`${JIKAN_BASE}/anime?${q.toString()}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  const seen = new Set<number>();
  const items: Anime[] = [];
  for (const raw of data.data || []) {
    if (seen.has(raw.mal_id)) continue;
    seen.add(raw.mal_id);
    items.push(mapAnime(raw));
  }
  return { items, hasNext: !!data.pagination?.has_next_page };
}

const FORMAT: Record<string, string> = { tv: "TV", movie: "MOVIE", ova: "OVA", ona: "ONA", special: "SPECIAL", music: "MUSIC" };
const STATUS: Record<string, string> = { airing: "RELEASING", complete: "FINISHED", upcoming: "NOT_YET_RELEASED" };
const SORT: Record<string, string> = { popularity: "POPULARITY_DESC", score: "SCORE_DESC", start_date: "START_DATE_DESC", title: "TITLE_ROMAJI" };

async function viaAniList(p: DiscoverParams, page: number, perPage: number): Promise<PageResult> {
  const explicitGenreSelected = (p.options || []).some((option) => ["Hentai", "Erotica"].includes(option.name));
  const options = (p.options || []).filter((option) => !["Hentai", "Erotica"].includes(option.name));
  const { genres, tags } = toAniListFilters(options);
  const search = p.q?.trim() || undefined;
  const sort = p.orderBy ? SORT[p.orderBy] : search ? "SEARCH_MATCH" : "POPULARITY_DESC";
  const query = `query ($page: Int, $perPage: Int, $search: String, $genre_in: [String], $genre_not_in: [String], $tag_in: [String], $format: MediaFormat, $status: MediaStatus, $score: Int, $sort: [MediaSort], $isAdult: Boolean) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { hasNextPage }
      media(type: ANIME, isAdult: $isAdult, search: $search, genre_in: $genre_in, genre_not_in: $genre_not_in, tag_in: $tag_in, format: $format, status: $status, averageScore_greater: $score, sort: $sort) { ${MEDIA_FIELDS} }
    }
  }`;
  const data = await gql(query, {
    page,
    perPage,
    search,
    genre_in: genres.length ? genres : undefined,
    genre_not_in: p.excludeMature ? ["Ecchi"] : undefined,
    tag_in: tags.length ? tags : undefined,
    format: p.type ? FORMAT[p.type] : undefined,
    status: p.status ? STATUS[p.status] : undefined,
    score: p.minScore ? Math.round(p.minScore * 10) : undefined,
    sort: [sort],
    isAdult: explicitGenreSelected ? true : p.includeAdult ? undefined : false,
  });
  const items = (data.Page.media as unknown[]).map(mapToAnime).filter(Boolean) as Anime[];
  return { items, hasNext: !!data.Page.pageInfo?.hasNextPage };
}

/**
 * One page of search / filter results. Jikan (MyAnimeList) first when every
 * selected filter has a MAL id, AniList otherwise or when Jikan is down.
 */
export async function discoverPage(p: DiscoverParams, page = 1, perPage = 24): Promise<PageResult> {
  const explicitGenreSelected = (p.options || []).some((option) => ["Hentai", "Erotica"].includes(option.name));
  if (explicitGenreSelected && !p.includeAdult) return { items: [], hasNext: false };

  const jikanCapable = (p.options || []).every((o) => o.id != null);
  if (jikanCapable) {
    try {
      return await withTimeout(viaJikan(p, page, perPage), 5000);
    } catch {
      /* fall through to AniList */
    }
  }
  return withTimeout(viaAniList(p, page, perPage), 8000);
}
