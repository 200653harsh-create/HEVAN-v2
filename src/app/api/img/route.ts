import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// Image proxy for MangaDex covers and chapter pages. The request is made
// server-side with no browser Referer, which avoids MangaDex's hotlink
// placeholder, and it also gets around ISPs that block MangaDex's image
// hosts. Locked to MangaDex hosts so it can't be used as an open proxy.
function allowed(host: string) {
  return host === "uploads.mangadex.org" || host === "mangadex.org" || host.endsWith(".mangadex.org") || host.endsWith(".mangadex.network");
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("u");
  let target: URL;
  try {
    target = new URL(raw || "");
  } catch {
    return NextResponse.json({ error: "Bad url" }, { status: 400 });
  }
  if (target.protocol !== "https:" || !allowed(target.hostname)) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; HEVAN/1.0)", Accept: "image/avif,image/webp,image/*,*/*" },
    });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: `Upstream ${upstream.status}` }, { status: 502 });
    }
    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=604800, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  }
}
