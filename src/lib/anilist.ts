import { Anime } from "@/types/anime";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

// We map AniList's idMal field back onto our Anime.mal_id, because the
// rest of the app (routing, stream servers, watchlist) is keyed on MAL id.
// Entries with no MAL mapping are dropped rather than shown broken.
export const MEDIA_FIELDS = `
  id
  idMal
  title { romaji english }
  episodes
  averageScore
  status
  genres
  duration
  bannerImage
  isAdult
  description(asHtml: false)
  coverImage { extraLarge large }
`;

export function mapToAnime(m: any): Anime | null {
  if (!m.idMal) return null;
  return {
    mal_id: m.idMal,
    title: m.title?.english || m.title?.romaji || "Untitled",
    score: typeof m.averageScore === "number" ? m.averageScore / 10 : undefined,
    episodes: m.episodes ?? null,
    status: m.status,
    banner: m.bannerImage || undefined,
    rating: m.isAdult ? "Rx - Hentai" : undefined,
    synopsis: typeof m.description === "string" ? m.description.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 320) : undefined,
    genres: m.genres || undefined,
    duration: typeof m.duration === "number" ? `${m.duration} min per ep` : undefined,
    images: {
      webp: {
        large_image_url: m.coverImage?.extraLarge || m.coverImage?.large || "",
      },
    },
  };
}

export async function gql(query: string, variables: Record<string, unknown>) {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error("AniList blocked");
  const json = await res.json();
  if (json.errors) throw new Error("AniList query error");
  return json.data;
}

export async function fetchTopAnimeAniList(includeAdult = false): Promise<Anime[]> {
  const query = `
    query ($perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(sort: TRENDING_DESC, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, { perPage: 18, includeAdult: includeAdult ? undefined : false });
  return (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
}

export async function searchAnimeAniList(search: string, includeAdult = false): Promise<Anime[]> {
  const query = `
    query ($search: String, $perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(search: $search, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, { search, perPage: 18, includeAdult: includeAdult ? undefined : false });
  return (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
}

export async function fetchAnimeByMalIdAniList(malId: string): Promise<Anime | null> {
  const query = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: ANIME) { ${MEDIA_FIELDS} }
    }
  `;
  const data = await gql(query, { idMal: Number(malId) });
  return data.Media ? mapToAnime(data.Media) : null;
}

// Some third-party embed providers (e.g. VidPlus) only accept an AniList
// id, not a MAL id — this resolves one from the other via idMal. Returns
// null (never throws) so a lookup failure just means those servers don't
// show up, rather than breaking the whole watch page.
const WEEKDAY_NUM: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// Finds the most recent (today-or-earlier) UTC date matching the given
// weekday, so "Monday" always means "this week's Monday" rather than
// drifting into the future.
function mostRecentUtcDateForWeekday(day: string): Date {
  const target = WEEKDAY_NUM[day];
  const now = new Date();
  const diff = (now.getUTCDay() - target + 7) % 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff));
}

// AniList fallback for the broadcast calendar, since Jikan's /schedules
// endpoint fails whenever MAL itself is unreachable and had no fallback
// until now. Uses AniList's real airingSchedules data for the same UTC
// day window. Note: Jikan's day filter is based on Japan Standard Time
// broadcast slots, while this is a plain UTC day boundary — close enough
// to be useful, but titles airing right at the JST/UTC day edge could
// occasionally land on the adjacent day compared to Jikan's version.
export async function fetchScheduleForDayAniList(day: string, includeAdult = false): Promise<Anime[]> {
  const start = mostRecentUtcDateForWeekday(day);
  const airingAtGreater = Math.floor(start.getTime() / 1000);
  const airingAtLesser = airingAtGreater + 86400;

  const query = `
    query ($airingAt_greater: Int, $airingAt_lesser: Int, $perPage: Int) {
      Page(perPage: $perPage) {
        airingSchedules(airingAt_greater: $airingAt_greater, airingAt_lesser: $airingAt_lesser, sort: TIME) {
          media { ${MEDIA_FIELDS} }
        }
      }
    }
  `;
  const data = await gql(query, { airingAt_greater: airingAtGreater, airingAt_lesser: airingAtLesser, perPage: 25 });
  const seen = new Set<number>();
  const results: Anime[] = [];
  for (const sched of data.Page.airingSchedules as any[]) {
    const anime = mapToAnime(sched.media);
    if (anime && (includeAdult || !sched.media.isAdult) && !seen.has(anime.mal_id)) {
      seen.add(anime.mal_id);
      results.push(anime);
    }
  }
  return results.slice(0, 12);
}
export async function fetchUpcomingAnimeAniList(includeAdult = false): Promise<Anime[]> {
  const query = `
    query ($perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(status: NOT_YET_RELEASED, sort: POPULARITY_DESC, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, { perPage: 24, includeAdult: includeAdult ? undefined : false });
  return (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
}

export async function fetchAnimeByMonthAniList(year: number, month: number, includeAdult = false): Promise<Anime[]> {
  // AniList's fuzzy date filters take YYYYMMDD integers. No Jikan
  // equivalent exists for arbitrary month-range filtering, so this is
  // AniList-only rather than the usual Jikan-first pattern.
  const startOfMonth = year * 10000 + month * 100 + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const endOfMonth = year * 10000 + month * 100 + daysInMonth;

  const query = `
    query ($greater: FuzzyDateInt, $lesser: FuzzyDateInt, $perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(startDate_greater: $greater, startDate_lesser: $lesser, sort: POPULARITY_DESC, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, { greater: startOfMonth, lesser: endOfMonth, perPage: 24, includeAdult: includeAdult ? undefined : false });
  return (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
}

export interface AiredEpisode {
  genres?: string[];
  rating?: string;
  malId: number;
  title: string;
  image: string;
  episode: number;
  airingAt: number; // unix seconds
}

export async function fetchRecentlyAiredEpisodesAniList(includeAdult = false): Promise<AiredEpisode[]> {
  // No API (Jikan or AniList) exposes a purpose-built "latest uploaded
  // episodes across all anime" feed. This is the real, honest
  // equivalent: query AniList's airing-schedule data for episodes that
  // already aired (airingAt in the past), sorted most-recent-first.
  const nowSeconds = Math.floor(Date.now() / 1000);
  const query = `
    query ($airingAt_lesser: Int, $perPage: Int) {
      Page(perPage: $perPage) {
        airingSchedules(airingAt_lesser: $airingAt_lesser, sort: TIME_DESC) {
          episode
          airingAt
          media { idMal isAdult genres title { romaji english } coverImage { extraLarge large } }
        }
      }
    }
  `;
  const data = await gql(query, { airingAt_lesser: nowSeconds, perPage: 24 });
  const results: AiredEpisode[] = [];
  for (const sched of data.Page.airingSchedules as any[]) {
    if (!sched.media?.idMal || (!includeAdult && sched.media.isAdult)) continue;
    results.push({
      genres: sched.media.genres || [],
      rating: sched.media.isAdult ? "Rx - Adult" : undefined,
      malId: sched.media.idMal,
      title: sched.media.title?.english || sched.media.title?.romaji || "Untitled",
      image: sched.media.coverImage?.extraLarge || sched.media.coverImage?.large || "",
      episode: sched.episode,
      airingAt: sched.airingAt,
    });
  }
  return results;
}

export async function fetchAniListIdFromMal(malId: string): Promise<number | null> {
  const query = `query ($idMal: Int) { Media(idMal: $idMal, type: ANIME) { id } }`;
  try {
    const data = await gql(query, { idMal: Number(malId) });
    return data.Media?.id ?? null;
  } catch {
    return null;
  }
}

export async function fetchLatestAnimeAniList(includeAdult = false): Promise<Anime[]> {
  const query = `
    query ($perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(sort: START_DATE_DESC, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, { perPage: 18, includeAdult: includeAdult ? undefined : false });
  return (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
}

interface AniListDiscoverFilters {
  includeAdult?: boolean;
  genreNames?: string[];
  status?: "airing" | "complete" | "upcoming";
  type?: "tv" | "movie" | "ova" | "special" | "ona" | "music";
  minScore?: number;
  orderBy?: "score" | "popularity" | "start_date" | "title";
}

const ANILIST_STATUS: Record<string, string> = {
  airing: "RELEASING",
  complete: "FINISHED",
  upcoming: "NOT_YET_RELEASED",
};
const ANILIST_FORMAT: Record<string, string> = {
  tv: "TV",
  movie: "MOVIE",
  ova: "OVA",
  special: "SPECIAL",
  ona: "ONA",
  music: "MUSIC",
};
const ANILIST_SORT: Record<string, string> = {
  popularity: "POPULARITY_DESC",
  score: "SCORE_DESC",
  start_date: "START_DATE_DESC",
  title: "TITLE_ROMAJI",
};

// AniList doesn't have an MPAA-style rating field, so the "rating" filter
// is Jikan-only — this fallback simply ignores it rather than pretending
// to filter by something AniList can't express.
export async function discoverAnimeAniList(filters: AniListDiscoverFilters): Promise<Anime[]> {
  const query = `
    query ($genre_in: [String], $status: MediaStatus, $format: MediaFormat, $sort: [MediaSort], $perPage: Int, $includeAdult: Boolean) {
      Page(perPage: $perPage) {
        media(genre_in: $genre_in, status: $status, format: $format, sort: $sort, type: ANIME, isAdult: $includeAdult) { ${MEDIA_FIELDS} }
      }
    }
  `;
  const data = await gql(query, {
    genre_in: filters.genreNames?.length ? filters.genreNames : undefined,
    status: filters.status ? ANILIST_STATUS[filters.status] : undefined,
    format: filters.type ? ANILIST_FORMAT[filters.type] : undefined,
    sort: [ANILIST_SORT[filters.orderBy || "popularity"] || "POPULARITY_DESC"],
    perPage: 24,
    includeAdult: filters.includeAdult ? undefined : false,
  });
  let results = (data.Page.media as any[]).map(mapToAnime).filter(Boolean) as Anime[];
  if (filters.minScore) {
    results = results.filter((a) => (a.score || 0) >= filters.minScore!);
  }
  return results;
}

export interface AiringInfo {
  status: string | null; // FINISHED | RELEASING | NOT_YET_RELEASED | CANCELLED | HIATUS
  totalEpisodes: number | null;
  nextEpisode: number | null;
  nextAiringAt: number | null; // unix seconds
  season: string | null;
  seasonYear: number | null;
  episodeThumbs: Record<number, string>; // per-episode images when AniList has them
}

// Real airing state straight from AniList — the source for "only aired
// episodes" and the next-episode air date. Returns null (never throws)
// so the player simply falls back to Jikan's episode list.
export async function fetchAiringInfoAniList(malId: string): Promise<AiringInfo | null> {
  const query = `query ($idMal: Int) {
    Media(idMal: $idMal, type: ANIME) {
      status episodes season seasonYear
      streamingEpisodes { title thumbnail }
      nextAiringEpisode { episode airingAt }
    }
  }`;
  try {
    const data = await gql(query, { idMal: Number(malId) });
    const m = data.Media;
    if (!m) return null;
    return {
      status: m.status ?? null,
      totalEpisodes: m.episodes ?? null,
      nextEpisode: m.nextAiringEpisode?.episode ?? null,
      nextAiringAt: m.nextAiringEpisode?.airingAt ?? null,
      season: m.season ?? null,
      seasonYear: m.seasonYear ?? null,
      episodeThumbs: thumbsFrom(m.streamingEpisodes),
    };
  } catch {
    return null;
  }
}


// AniList lists streaming episodes as {title: "Episode 5 - Name", thumbnail}.
function thumbsFrom(list: { title?: string; thumbnail?: string }[] | null | undefined): Record<number, string> {
  const out: Record<number, string> = {};
  for (const e of list || []) {
    const n = Number((e.title || "").match(/(?:episode|ep\.?)\s*(\d+)/i)?.[1]);
    if (n && e.thumbnail && !out[n]) out[n] = e.thumbnail;
  }
  return out;
}

const RELATION_LABEL: Record<string, string> = {
  PREQUEL: "Prequel",
  SEQUEL: "Sequel",
  PARENT: "Parent story",
  SIDE_STORY: "Side story",
  SPIN_OFF: "Spin-off",
  ALTERNATIVE: "Alternative version",
  SUMMARY: "Summary",
  ADAPTATION: "Adaptation",
  CHARACTER: "Shared characters",
  SOURCE: "Source",
  COMPILATION: "Compilation",
  CONTAINS: "Contains",
  OTHER: "Other",
};

export interface RelationBundle {
  relations: import("@/types/anime").AnimeRelation[];
  posters: Record<number, { title: string; image: string }>;
}

// One AniList call returns relations *with* posters, so the Related tab
// doesn't need a dozen extra Jikan lookups.
export async function fetchRelationsAniList(malId: string, includeAdult = false): Promise<RelationBundle> {
  const query = `query ($idMal: Int) {
    Media(idMal: $idMal, type: ANIME) {
      relations { edges {
        relationType(version: 2)
        node { idMal type isAdult title { romaji english } coverImage { extraLarge large } }
      } }
    }
  }`;
  const data = await gql(query, { idMal: Number(malId) });
  const groups = new Map<string, import("@/types/anime").AnimeRelation>();
  const posters: Record<number, { title: string; image: string }> = {};
  for (const edge of data.Media?.relations?.edges || []) {
    const node = edge.node;
    if (!node?.idMal || (!includeAdult && node.isAdult)) continue;
    const label = RELATION_LABEL[edge.relationType] || "Other";
    const name = node.title?.english || node.title?.romaji || "Untitled";
    const type = node.type === "ANIME" ? "anime" : "manga";
    if (!groups.has(label)) groups.set(label, { relation: label, entries: [] });
    groups.get(label)!.entries.push({ mal_id: node.idMal, name, type });
    if (type === "anime") posters[node.idMal] = { title: name, image: node.coverImage?.extraLarge || node.coverImage?.large || "" };
  }
  const order = ["Prequel", "Sequel", "Parent story", "Alternative version", "Side story", "Spin-off", "Summary", "Compilation", "Contains", "Shared characters", "Adaptation", "Source", "Other"];
  const relations = Array.from(groups.values()).sort((a, b) => order.indexOf(a.relation) - order.indexOf(b.relation));
  return { relations, posters };
}

export async function fetchRecommendationsAniList(malId: string, includeAdult = false): Promise<import("@/types/anime").AnimeRecommendation[]> {
  const query = `query ($idMal: Int) {
    Media(idMal: $idMal, type: ANIME) {
      recommendations(sort: RATING_DESC, perPage: 18) {
        nodes { rating mediaRecommendation { idMal isAdult title { romaji english } coverImage { extraLarge large } } }
      }
    }
  }`;
  const data = await gql(query, { idMal: Number(malId) });
  const out: import("@/types/anime").AnimeRecommendation[] = [];
  for (const n of data.Media?.recommendations?.nodes || []) {
    const m = n.mediaRecommendation;
    if (!m?.idMal || (!includeAdult && m.isAdult)) continue;
    out.push({
      mal_id: m.idMal,
      title: m.title?.english || m.title?.romaji || "Untitled",
      image: m.coverImage?.extraLarge || m.coverImage?.large || "",
      votes: Math.max(0, n.rating ?? 0),
    });
  }
  return out.slice(0, 15);
}
