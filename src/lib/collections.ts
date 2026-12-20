import { Anime } from "@/types/anime";
import { JIKAN_BASE } from "@/lib/constants";
import { throttledFetch } from "@/lib/jikanThrottle";
import { MEDIA_FIELDS, gql, mapToAnime } from "@/lib/anilist";
import { mapAnime } from "@/lib/jikan";

export interface CollectionDef {
  id: string;
  title: string;
  blurb: string;
  group: "category" | "genre";
  // Jikan (MyAnimeList) request
  jikan: { path: string; params?: Record<string, string> };
  // AniList fallback
  anilist: { sort: string; status?: string; format?: string; genre?: string };
}

const genre = (id: string, name: string, jikanId: number, anilistGenre: string): CollectionDef => ({
  id: `genre-${id}`,
  title: name,
  blurb: `Popular ${name.toLowerCase()} anime`,
  group: "genre",
  jikan: { path: "/anime", params: { genres: String(jikanId), order_by: "popularity", sort: "asc", min_score: "6" } },
  anilist: { sort: "POPULARITY_DESC", genre: anilistGenre },
});

export const COLLECTIONS: CollectionDef[] = [
  { id: "trending", title: "Trending Now", blurb: "What everyone is watching right now", group: "category", jikan: { path: "/top/anime", params: { filter: "airing" } }, anilist: { sort: "TRENDING_DESC" } },
  { id: "latest", title: "Newly Started", blurb: "Just began airing", group: "category", jikan: { path: "/anime", params: { order_by: "start_date", sort: "desc", status: "airing" } }, anilist: { sort: "START_DATE_DESC", status: "RELEASING" } },
  { id: "airing", title: "Currently Airing", blurb: "This season's simulcasts", group: "category", jikan: { path: "/seasons/now" }, anilist: { sort: "POPULARITY_DESC", status: "RELEASING" } },
  { id: "top-rated", title: "Top Rated", blurb: "The highest-scored anime of all time", group: "category", jikan: { path: "/top/anime" }, anilist: { sort: "SCORE_DESC" } },
  { id: "popular", title: "Most Popular", blurb: "All-time most watched", group: "category", jikan: { path: "/top/anime", params: { filter: "bypopularity" } }, anilist: { sort: "POPULARITY_DESC" } },
  { id: "movies", title: "Top Movies", blurb: "Best anime films", group: "category", jikan: { path: "/top/anime", params: { type: "movie" } }, anilist: { sort: "SCORE_DESC", format: "MOVIE" } },
  { id: "favorites", title: "Fan Favourites", blurb: "Most favourited by the community", group: "category", jikan: { path: "/top/anime", params: { filter: "favorite" } }, anilist: { sort: "FAVOURITES_DESC" } },
  { id: "upcoming", title: "Coming Soon", blurb: "Announced and not yet released", group: "category", jikan: { path: "/seasons/upcoming" }, anilist: { sort: "POPULARITY_DESC", status: "NOT_YET_RELEASED" } },

  genre("action", "Action", 1, "Action"),
  genre("adventure", "Adventure", 2, "Adventure"),
  genre("comedy", "Comedy", 4, "Comedy"),
  genre("drama", "Drama", 8, "Drama"),
  genre("fantasy", "Fantasy", 10, "Fantasy"),
  genre("romance", "Romance", 22, "Romance"),
  genre("scifi", "Sci-Fi", 24, "Sci-Fi"),
  genre("slice-of-life", "Slice of Life", 36, "Slice of Life"),
  genre("supernatural", "Supernatural", 37, "Supernatural"),
  genre("mystery", "Mystery", 7, "Mystery"),
  genre("horror", "Horror", 14, "Horror"),
  genre("sports", "Sports", 30, "Sports"),
  genre("mecha", "Mecha", 18, "Mecha"),
  genre("psychological", "Psychological", 40, "Psychological"),
];

export const getCollection = (id: string) => COLLECTIONS.find((c) => c.id === id);

export interface CollectionPage {
  items: Anime[];
  hasNext: boolean;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}

async function fromJikan(def: CollectionDef, page: number, perPage: number, includeAdult: boolean): Promise<CollectionPage> {
  const params = new URLSearchParams({ ...(def.jikan.params || {}), page: String(page), limit: String(perPage), sfw: String(!includeAdult) });
  const res = await throttledFetch(`${JIKAN_BASE}${def.jikan.path}?${params.toString()}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  const seen = new Set<number>();
  const items: Anime[] = [];
  for (const raw of data.data || []) {
    if (seen.has(raw.mal_id)) continue; // seasonal endpoints can repeat entries
    seen.add(raw.mal_id);
    items.push(mapAnime(raw));
  }
  if (items.length === 0) throw new Error("empty");
  return { items, hasNext: !!data.pagination?.has_next_page };
}

async function fromAniList(def: CollectionDef, page: number, perPage: number, includeAdult: boolean): Promise<CollectionPage> {
  const query = `query ($page: Int, $perPage: Int, $sort: [MediaSort], $status: MediaStatus, $format: MediaFormat, $genre: String, $includeAdult: Boolean) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { hasNextPage }
      media(type: ANIME, isAdult: $includeAdult, sort: $sort, status: $status, format: $format, genre: $genre) { ${MEDIA_FIELDS} }
    }
  }`;
  const a = def.anilist;
  const data = await gql(query, {
    page,
    perPage,
    sort: [a.sort],
    status: a.status,
    format: a.format,
    genre: a.genre,
    includeAdult: includeAdult ? undefined : false,
  });
  const items = (data.Page.media as unknown[]).map(mapToAnime).filter(Boolean) as Anime[];
  return { items, hasNext: !!data.Page.pageInfo?.hasNextPage };
}

/** Jikan first, AniList if Jikan/MyAnimeList is unreachable. */
export async function fetchCollectionPage(def: CollectionDef, page = 1, perPage = 24, includeAdult = false): Promise<CollectionPage> {
  try {
    return await withTimeout(fromJikan(def, page, perPage, includeAdult), 4500);
  } catch {
    return await withTimeout(fromAniList(def, page, perPage, includeAdult), 6000);
  }
}
