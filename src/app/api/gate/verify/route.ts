import { NextRequest, NextResponse } from "next/server";
import { checkAccessCode, gateToken } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = await rateLimit(`gate:${clientIp(request)}`, 10, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let code: unknown;
  try {
    code = (await request.json())?.code;
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  if (!(await checkAccessCode(code))) {
    return NextResponse.json({ ok: false, error: "Incorrect code" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  // httpOnly + signed with the current code: scripts can't forge it, and
  // changing the code in the admin panel invalidates every old cookie.
  res.cookies.set("hevan_gate", await gateToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
