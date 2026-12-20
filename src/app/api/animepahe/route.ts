import { NextRequest, NextResponse } from "next/server";
import { resolveAnimePahe } from "@/lib/animepahe";
import { ROUTE_CACHE_TTL_MS } from "@/lib/constants";

const cache = new Map<string, { data: unknown; expires: number }>();

function getCached(key: string) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  return null;
}

function setCached(key: string, data: unknown) {
  cache.set(key, { data, expires: Date.now() + ROUTE_CACHE_TTL_MS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const malId = searchParams.get("malId");
  const title = searchParams.get("title");
  const episode = Number(searchParams.get("ep") || "1");

  if (!malId || !title) {
    return NextResponse.json({ error: "Missing malId or title" }, { status: 400 });
  }

  const cacheKey = `${malId}:${episode}`;
  const cached = getCached(cacheKey);
  if (cached) return NextResponse.json({ result: cached });

  try {
    const result = await resolveAnimePahe(malId, title, episode);
    // Only cache a real match — transient failures (blocked, timeout,
    // no results) shouldn't get "stuck" for the cache TTL when a retry
    // moments later might succeed.
    if (result.status === "found") setCached(cacheKey, result);
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json(
      { result: { status: "upstream_error", message: "AnimePahe unreachable" } }
    );
  }
}
