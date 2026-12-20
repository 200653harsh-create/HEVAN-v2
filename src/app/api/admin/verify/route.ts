import { NextRequest, NextResponse } from "next/server";
import { checkAdminCode } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = await rateLimit(`admin:${clientIp(request)}`, 8, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }
  try {
    const { code } = await request.json();
    if (!(await checkAdminCode(code))) return NextResponse.json({ ok: false, error: "Incorrect admin code" }, { status: 401 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
}
