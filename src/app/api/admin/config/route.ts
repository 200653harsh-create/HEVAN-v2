import { NextRequest, NextResponse } from "next/server";
import { checkAdminCode, getConfig, publicConfig, setAccessCode, setAdminCode, updateConfig } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { ALL_SERVER_NAMES } from "@/lib/constants";
import { MAX_CUSTOM_SERVERS, validateCustomServer } from "@/lib/customServers";
import type { AdminGirlConfig, SiteConfig } from "@/types/siteConfig";

export const dynamic = "force-dynamic";

// Public: everything the site needs to render, with credentials stripped.
export async function GET() {
  return NextResponse.json({ config: publicConfig(await getConfig()) });
}

function cleanGirl(input: unknown): AdminGirlConfig | null {
  if (!input || typeof input !== "object") return null;
  const g = input as Partial<AdminGirlConfig>;
  const c = g.character;
  const character =
    c && typeof c.name === "string" && typeof c.image === "string" && /^https:\/\//.test(c.image)
      ? { name: c.name.slice(0, 80), series: String(c.series ?? "").slice(0, 120), image: c.image.slice(0, 500) }
      : null;
  return { enabled: !!g.enabled, character };
}

// Save appearance / server / assistant settings.
export async function PATCH(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!(await checkAdminCode(body.code))) return NextResponse.json({ error: "Invalid admin code" }, { status: 401 });

  const partial: Parameters<typeof updateConfig>[0] = {};
  if (body.background) partial.background = body.background as SiteConfig["background"];
  if (body.textVideo) partial.textVideo = body.textVideo as SiteConfig["textVideo"];
  if (typeof body.matureContent === "boolean") partial.matureContent = body.matureContent;
  const current = await getConfig();
  if (Array.isArray(body.customServers)) {
    if (body.customServers.length > MAX_CUSTOM_SERVERS) {
      return NextResponse.json({ error: `You can add up to ${MAX_CUSTOM_SERVERS} custom servers.` }, { status: 400 });
    }
    const list: NonNullable<typeof partial.customServers> = [];
    const seen = new Set<string>();
    for (const raw of body.customServers) {
      const v = validateCustomServer(raw);
      if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
      const key = v.value.name.toLowerCase();
      if (seen.has(key)) return NextResponse.json({ error: `Two custom servers are both called "${v.value.name}".` }, { status: 400 });
      seen.add(key);
      list.push(v.value);
    }
    partial.customServers = list;
  }
  // The disabled list may only name servers that exist (built-in or custom);
  // removing a custom server also removes it from the disabled list.
  if (Array.isArray(body.disabledServers) || partial.customServers) {
    const allowed = new Set<string>([...ALL_SERVER_NAMES, ...(partial.customServers ?? current.customServers).map((s) => s.name)]);
    const requested = Array.isArray(body.disabledServers) ? body.disabledServers : current.disabledServers;
    partial.disabledServers = requested.filter((s): s is string => typeof s === "string" && allowed.has(s));
  }
  if (body.adminGirl) {
    const girl = cleanGirl(body.adminGirl);
    if (girl) partial.adminGirl = girl;
  }
  const updated = await updateConfig(partial);
  return NextResponse.json({ config: publicConfig(updated) });
}

// Change the visitor (entrance) code or the admin code.
export async function POST(request: NextRequest) {
  const limit = await rateLimit(`codechange:${clientIp(request)}`, 8, 600);
  if (!limit.ok) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  let body: { currentCode?: unknown; newCode?: unknown; target?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const { currentCode, newCode, target } = body;
  if (target !== "access" && target !== "admin") return NextResponse.json({ error: "Unknown target" }, { status: 400 });
  // Both changes require the CURRENT ADMIN code.
  if (!(await checkAdminCode(currentCode))) return NextResponse.json({ error: "Current admin code is incorrect" }, { status: 401 });
  if (typeof newCode !== "string") return NextResponse.json({ error: "New code is missing" }, { status: 400 });

  const min = target === "admin" ? 8 : 4;
  if (newCode.length < min) return NextResponse.json({ error: `New ${target === "admin" ? "admin" : "entrance"} code must be at least ${min} characters` }, { status: 400 });
  if (newCode.length > 64) return NextResponse.json({ error: "New code is too long (max 64)" }, { status: 400 });
  if (target === "admin" && newCode === currentCode) return NextResponse.json({ error: "New admin code must be different from the current one" }, { status: 400 });

  if (target === "admin") await setAdminCode(newCode);
  else await setAccessCode(newCode);
  return NextResponse.json({ ok: true, target });
}
