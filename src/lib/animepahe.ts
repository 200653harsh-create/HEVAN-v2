const ANIMEPAHE_API = "https://myapi-psi-wheat.vercel.app";

export interface AnimePaheSource {
  url: string;
  quality: string; // e.g. "1080p", "720p" — as reported by AnimePahe itself
  audio: string; // "jpn" = sub, "eng" = dub
}

export interface AnimePaheResolved {
  embedUrl: string;
  qualities: AnimePaheSource[];
  matchedTitle: string;
}

export type AnimePaheResult =
  | { status: "found"; data: AnimePaheResolved }
  | { status: "no_search_results" }
  | { status: "no_mal_match" }
  | { status: "episode_not_found" }
  | { status: "upstream_error"; message: string };

interface SearchResult {
  id: number;
  title: string;
  session: string;
  year: number;
  type: string;
}

interface AnimeBundle {
  session: string;
  episodes: { id: number; number: number; title: string; session: string }[];
  ids: { anilist: number | null; myanimelist: number | null };
}

async function searchTitles(title: string): Promise<SearchResult[]> {
  const res = await fetch(`${ANIMEPAHE_API}/search?q=${encodeURIComponent(title)}`);
  if (!res.ok) throw new Error("AnimePahe search failed");
  return res.json();
}

async function getAnimeBundle(session: string): Promise<AnimeBundle> {
  const res = await fetch(`${ANIMEPAHE_API}/anime?session=${session}`);
  if (!res.ok) throw new Error("AnimePahe anime lookup failed");
  return res.json();
}

async function getSources(
  animeSession: string,
  episodeSession: string
): Promise<AnimePaheSource[]> {
  const res = await fetch(
    `${ANIMEPAHE_API}/sources?anime_session=${animeSession}&episode_session=${episodeSession}`
  );
  if (!res.ok) throw new Error("AnimePahe sources failed");
  return res.json();
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

/**
 * Resolves an AnimePahe embed for a given MAL id + episode number.
 *
 * Safety: AnimePahe only takes a title search, not a MAL id directly, so
 * a naive "use the first search result" approach risks embedding the
 * wrong show entirely. Instead, for each candidate we fetch AnimePahe's
 * own /anime?session= bundle (which includes its own MAL id mapping) and
 * only proceed once that mapping matches the MAL id we're looking for.
 * If nothing in the top results matches, we return null rather than guess.
 *
 * Verification: /sources returns real per-episode {quality, audio} pairs
 * as reported by AnimePahe's own scrape — this is genuine data, not a
 * hardcoded claim, so the caller can show the person what's actually
 * available for this specific episode rather than a blanket promise.
 *
 * Performance: candidate bundles are checked in parallel (not one at a
 * time) and each network call has its own timeout, so a single slow
 * candidate can't stall the whole lookup — a prior version could hang
 * indefinitely with no feedback if AnimePahe was slow to respond.
 */
export async function resolveAnimePahe(
  malId: string,
  title: string,
  episode: number
): Promise<AnimePaheResult> {
  let candidates: SearchResult[] = [];
  try {
    candidates = await withTimeout(searchTitles(title), 6000);
  } catch (err) {
    return { status: "upstream_error", message: (err as Error).message };
  }

  if (candidates.length === 0) return { status: "no_search_results" };

  const bundles = await Promise.all(
    candidates.slice(0, 5).map(async (candidate) => {
      try {
        const bundle = await withTimeout(getAnimeBundle(candidate.session), 6000);
        return { candidate, bundle };
      } catch {
        return null;
      }
    })
  );

  const match = bundles.find(
    (b) => b && String(b.bundle.ids?.myanimelist) === String(malId)
  );
  if (!match) return { status: "no_mal_match" };

  const ep = match.bundle.episodes.find((e) => Number(e.number) === episode);
  if (!ep) return { status: "episode_not_found" };

  let qualities: AnimePaheSource[] = [];
  try {
    qualities = await withTimeout(getSources(match.candidate.session, ep.session), 6000);
  } catch {
    qualities = [];
  }

  return {
    status: "found",
    data: {
      embedUrl: `${ANIMEPAHE_API}/embed?anime_session=${match.candidate.session}&episode_session=${ep.session}&title=${encodeURIComponent(
        ep.title || `Episode ${episode}`
      )}`,
      qualities,
      matchedTitle: match.candidate.title,
    },
  };
}
