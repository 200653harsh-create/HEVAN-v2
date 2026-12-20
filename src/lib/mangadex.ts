import { Manga, MangaChapter } from "@/types/manga";
import { MANGADEX_BASE } from "@/lib/constants";

async function mangaDexJson(url: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "Hevan/8.1" },
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`MangaDex ${res.status}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      if (attempt === 0)
        await new Promise((resolve) => setTimeout(resolve, 500));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

// MangaDex's image hosts reject or placeholder requests that arrive with a
// browser Referer from another site (that's the "You can read this at
// mangadex.org" tile), and many ISPs block *.mangadex.network outright.
// Everything is fetched through our own /api/img proxy instead.
export function proxyImage(url: string) {
  return `/api/img?u=${encodeURIComponent(url)}`;
}

function coverUrlFor(mangaId: string, fileName: string) {
  return proxyImage(`https://uploads.mangadex.org/covers/${mangaId}/${fileName}.512.jpg`);
}

// The admin switch controls every MangaDex content rating.
const ratings = (adultAllowed: boolean) =>
  adultAllowed
    ? "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic"
    : "contentRating[]=safe";

interface MangaDexItem {
  id: string;
  attributes?: { title?: Record<string, string>; status?: string };
  relationships?: { type: string; attributes?: { fileName?: string } }[];
}

function mapManga(m: MangaDexItem): Manga {
  const cover = m.relationships?.find((r) => r.type === "cover_art");
  const title = m.attributes?.title?.en || Object.values(m.attributes?.title || {})[0] || "Untitled";
  return {
    id: m.id,
    title,
    status: m.attributes?.status,
    coverUrl: cover?.attributes?.fileName ? coverUrlFor(m.id, cover.attributes.fileName) : "",
  };
}

export interface MangaPage {
  items: Manga[];
  hasMore: boolean;
}

async function listManga(params: string, mature: boolean, offset: number, limit: number): Promise<MangaPage> {
  const data = await mangaDexJson(`${MANGADEX_BASE}/manga?${params}&limit=${limit}&offset=${offset}&includes[]=cover_art&${ratings(mature)}`);
  const items = ((data.data || []) as MangaDexItem[]).map(mapManga);
  return { items, hasMore: offset + items.length < (data.total ?? 0) && offset + limit < 10000 };
}

export const fetchRecentlyUpdatedManga = (mature = false, offset = 0, limit = 18) =>
  listManga("order[latestUploadedChapter]=desc", mature, offset, limit);

export const fetchPopularManga = (mature = false, offset = 0, limit = 24) =>
  listManga("order[followedCount]=desc", mature, offset, limit);

export const searchManga = (query: string, mature = false, offset = 0, limit = 24) =>
  listManga(`title=${encodeURIComponent(query)}`, mature, offset, limit);

export async function fetchChapters(mangaId: string, mature = false): Promise<MangaChapter[]> {
  // Prefer English chapters first (matches the reader's expected reading
  // direction/labeling), but if a title has no English translation on
  // MangaDex, retry with no language filter rather than showing "no
  // chapters" for a manga that actually has chapters in other languages.
  const tryFetch = async (langFilter: string) => {
    const data = await mangaDexJson(
      `${MANGADEX_BASE}/manga/${mangaId}/feed?${langFilter}order[chapter]=asc&limit=100&${ratings(mature)}`,
    );
    return (data.data || []).map((c: any) => ({
      id: c.id,
      chapter: c.attributes?.chapter || "?",
      title: c.attributes?.title,
      pages: c.attributes?.pages || 0,
      lang: c.attributes?.translatedLanguage,
    }));
  };

  const english = await tryFetch("translatedLanguage[]=en&");
  if (english.length > 0) return english;

  // No English chapters found — broaden to any available language rather
  // than leaving the reader empty.
  return tryFetch("");
}

export async function fetchChapterPages(chapterId: string, adultAllowed = false): Promise<string[]> {
  if (!adultAllowed) {
    const chapter = await mangaDexJson(`${MANGADEX_BASE}/chapter/${chapterId}`);
    const mangaId = chapter.data?.relationships?.find((r: { type: string }) => r.type === "manga")?.id;
    if (!mangaId) throw new Error("Unable to verify manga content rating");
    const manga = await mangaDexJson(`${MANGADEX_BASE}/manga/${mangaId}`);
    if (manga.data?.attributes?.contentRating !== "safe") {
      throw new Error("This manga's rating is disabled by the site admin");
    }
  }
  const data = await mangaDexJson(
    `${MANGADEX_BASE}/at-home/server/${chapterId}`,
  );
  const baseUrl = data.baseUrl;
  const hash = data.chapter?.hash;
  const files = data.chapter?.data || [];
  return files.map((f: string) => proxyImage(`${baseUrl}/data/${hash}/${f}`));
}
