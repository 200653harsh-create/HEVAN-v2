import { NextRequest, NextResponse } from "next/server";
import { fetchPopularManga, searchManga, fetchChapters, fetchChapterPages, fetchRecentlyUpdatedManga } from "@/lib/mangadex";
import { ROUTE_CACHE_TTL_MS } from "@/lib/constants";
import { getConfig } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

// Short in-memory cache so repeated requests don't hammer MangaDex.
const cache = new Map<string, { payload: unknown; expires: number }>();

const PAGE_SIZE = 24;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "list";
  const query = searchParams.get("q") || "";
  const mangaId = searchParams.get("mangaId") || "";
  const chapterId = searchParams.get("chapterId") || "";
  const offset = Math.max(0, Math.min(9000, Number(searchParams.get("offset")) || 0));

  // The admin's switch decides which content ratings are requested.
  const mature = (await getConfig()).matureContent;

  const key = `${type}:${query}:${mangaId}:${chapterId}:${offset}:${mature}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return NextResponse.json(hit.payload);

  try {
    let payload: { data: unknown; hasMore?: boolean };
    switch (type) {
      case "search": {
        const page = await searchManga(query, mature, offset, PAGE_SIZE);
        payload = { data: page.items, hasMore: page.hasMore };
        break;
      }
      case "recent": {
        const page = await fetchRecentlyUpdatedManga(mature);
        payload = { data: page.items, hasMore: false };
        break;
      }
      case "chapters":
        if (!mangaId) return NextResponse.json({ error: "Missing mangaId" }, { status: 400 });
        payload = { data: await fetchChapters(mangaId, mature) };
        break;
      case "pages":
        if (!chapterId) return NextResponse.json({ error: "Missing chapterId" }, { status: 400 });
        payload = { data: await fetchChapterPages(chapterId, mature) };
        break;
      case "list":
      default: {
        const page = await fetchPopularManga(mature, offset, PAGE_SIZE);
        payload = { data: page.items, hasMore: page.hasMore };
      }
    }
    cache.set(key, { payload, expires: Date.now() + ROUTE_CACHE_TTL_MS });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: "MangaDex unreachable" }, { status: 502 });
  }
}
