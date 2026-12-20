import { JIKAN_BASE } from "@/lib/constants";
import { throttledFetch } from "@/lib/jikanThrottle";

export type FilterGroup = "Genres" | "Themes" | "Demographics";
export interface FilterOption {
  name: string;
  group: FilterGroup;
  id?: number; // MyAnimeList genre id (only when loaded from Jikan)
}

// Complete MyAnimeList genre / theme / demographic names. Used when Jikan is
// unreachable (the filters then run through AniList by name).
const STATIC: Record<FilterGroup, string[]> = {
  Genres: ["Action", "Adventure", "Avant Garde", "Award Winning", "Boys Love", "Comedy", "Drama", "Fantasy", "Girls Love", "Gourmet", "Horror", "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Suspense"],
  Themes: ["Adult Cast", "Anthropomorphic", "CGDCT", "Childcare", "Combat Sports", "Crossdressing", "Delinquents", "Detective", "Educational", "Gag Humor", "Gore", "Harem", "High Stakes Game", "Historical", "Idols (Female)", "Idols (Male)", "Isekai", "Iyashikei", "Love Polygon", "Magical Sex Shift", "Mahou Shoujo", "Martial Arts", "Mecha", "Medical", "Military", "Music", "Mythology", "Organized Crime", "Otaku Culture", "Parody", "Performing Arts", "Pets", "Psychological", "Racing", "Reincarnation", "Reverse Harem", "Romantic Subtext", "Samurai", "School", "Showbiz", "Space", "Strategy Game", "Super Power", "Survival", "Team Sports", "Time Travel", "Vampire", "Video Game", "Visual Arts", "Workplace"],
  Demographics: ["Josei", "Kids", "Seinen", "Shoujo", "Shounen"],
};

const ADULT_GENRES: FilterOption[] = [
  { name: "Ecchi", group: "Genres", id: 9 },
  { name: "Hentai", group: "Genres", id: 12 },
  { name: "Erotica", group: "Genres", id: 49 },
];

const staticOptions = (mature: boolean): FilterOption[] => [
  ...(Object.keys(STATIC) as FilterGroup[]).flatMap((group) => STATIC[group].map((name) => ({ name, group }))),
  ...(mature ? ADULT_GENRES : []),
];

interface JikanGenre { mal_id: number; name: string }

async function loadGroup(filter: string, group: FilterGroup): Promise<FilterOption[]> {
  const res = await throttledFetch(`${JIKAN_BASE}/genres/anime?filter=${filter}`);
  if (!res.ok) throw new Error("Jikan blocked");
  const data = await res.json();
  return ((data.data || []) as JikanGenre[]).map((g) => ({ name: g.name, group, id: g.mal_id }));
}

const cache = new Map<boolean, FilterOption[]>();

/** Every genre, theme and demographic, plus adult genres when enabled. */
export async function fetchFilterOptions(mature: boolean): Promise<FilterOption[]> {
  const hit = cache.get(mature);
  if (hit) return hit;
  try {
    const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000));
    const loaded = await Promise.race([
      Promise.all([loadGroup("genres", "Genres"), loadGroup("themes", "Themes"), loadGroup("demographics", "Demographics")]),
      timeout,
    ]);
    let options = loaded.flat();
    if (mature) {
      const explicit = await loadGroup("explicit_genres", "Genres").catch(() => []);
      const adultNames = ADULT_GENRES.map((g) => g.name);
      options = [
        ...options.filter((g) => !adultNames.includes(g.name)),
        ...ADULT_GENRES.map((genre) => ({
          ...genre,
          ...explicit.find((g) => g.name === genre.name),
        })),
      ];
    }
    cache.set(mature, options);
    return options;
  } catch {
    return staticOptions(mature);
  }
}

// ── translating Jikan names to AniList genres / tags for the fallback ────
const ANILIST_GENRES = new Set(["Action", "Adventure", "Comedy", "Drama", "Ecchi", "Fantasy", "Horror", "Mahou Shoujo", "Mecha", "Music", "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller"]);
const RENAMED: Record<string, { genre?: string; tag?: string }> = {
  Suspense: { genre: "Thriller" },
  "Boys Love": { tag: "Boys' Love" },
  "Girls Love": { tag: "Girls' Love" },
  Gourmet: { tag: "Food" },
  "Love Polygon": { tag: "Love Triangle" },
  "Magical Sex Shift": { tag: "Gender Bending" },
  Workplace: { tag: "Work" },
  "Organized Crime": { tag: "Yakuza" },
  "Award Winning": {}, // no AniList equivalent
};

export function toAniListFilters(options: FilterOption[]): { genres: string[]; tags: string[] } {
  const genres: string[] = [];
  const tags: string[] = [];
  for (const o of options) {
    const r = RENAMED[o.name];
    if (r) {
      if (r.genre) genres.push(r.genre);
      if (r.tag) tags.push(r.tag);
    } else if (ANILIST_GENRES.has(o.name)) genres.push(o.name);
    else tags.push(o.name);
  }
  return { genres, tags };
}
