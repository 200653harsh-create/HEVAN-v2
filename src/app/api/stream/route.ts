import { NextRequest, NextResponse } from "next/server";
import { MAL_STREAM_PROVIDERS, ANILIST_STREAM_PROVIDERS, Audio } from "@/lib/constants";
import { getConfig } from "@/lib/siteConfig";
import { buildCustomUrl } from "@/lib/customServers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const episode = searchParams.get("ep") || "1";
  const anilistId = searchParams.get("anilistId");
  const audio = (searchParams.get("audio") as Audio) === "dub" ? "dub" : "sub";
  if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

  // Servers the admin switched off never reach visitors.
  const config = await getConfig();
  const disabled = config.disabledServers;

  const servers = MAL_STREAM_PROVIDERS.filter((p) => !disabled.includes(p.name)).map((p) => ({
    name: p.name,
    url: p.build(id, episode, audio),
    audioNote: p.audioNote,
  }));
  if (anilistId) {
    servers.push(
      ...ANILIST_STREAM_PROVIDERS.filter((p) => !disabled.includes(p.name)).map((p) => ({
        name: p.name,
        url: p.build(anilistId, episode, audio),
        audioNote: p.audioNote,
      }))
    );
  }
  // Servers the admin added themselves (URL templates).
  for (const s of config.customServers) {
    if (disabled.includes(s.name)) continue;
    const sourceId = s.idType === "mal" ? id : anilistId;
    if (!sourceId) continue; // AniList-keyed server but no AniList id resolved
    servers.push({ name: s.name, url: buildCustomUrl(s, sourceId, episode, audio), audioNote: s.note });
  }

  return NextResponse.json({ servers, disabled });
}
