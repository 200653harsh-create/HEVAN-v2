// Custom embed servers: URL templates the admin can add without code.
// Client-safe (no server imports) so the admin form can validate and preview
// with exactly the same rules the API enforces.
import type { CustomServer } from "@/types/siteConfig";
import { ALL_SERVER_NAMES } from "@/lib/constants";

export const MAX_CUSTOM_SERVERS = 20;
export const SAMPLE_ID = 5114; // Fullmetal Alchemist: Brotherhood (same id on MAL and AniList)

export function buildCustomUrl(
  s: Pick<CustomServer, "urlTemplate" | "subValue" | "dubValue">,
  id: string | number,
  ep: string | number,
  audio: "sub" | "dub"
): string {
  const audioValue = audio === "dub" ? s.dubValue : s.subValue;
  return s.urlTemplate
    .split("{id}").join(encodeURIComponent(String(id)))
    .split("{ep}").join(encodeURIComponent(String(ep)))
    .split("{audio}").join(encodeURIComponent(audioValue));
}

type Result = { ok: true; value: CustomServer } | { ok: false; error: string };

const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 .+&()_-]{0,29}$/;
const VALUE_RE = /^[A-Za-z0-9_.-]{0,20}$/;

export function validateCustomServer(input: unknown): Result {
  if (!input || typeof input !== "object") return { ok: false, error: "Invalid server." };
  const s = input as Partial<CustomServer>;

  const name = String(s.name ?? "").trim();
  if (!NAME_RE.test(name)) return { ok: false, error: "Name: 1–30 characters — letters, numbers, spaces and . + & ( ) _ - only." };
  if (ALL_SERVER_NAMES.some((n) => n.toLowerCase() === name.toLowerCase())) return { ok: false, error: `"${name}" is already a built-in server name.` };

  const template = String(s.urlTemplate ?? "").trim();
  if (template.length > 300) return { ok: false, error: "URL is too long (max 300 characters)." };
  if (!template.startsWith("https://")) return { ok: false, error: "The URL must start with https:// (browsers block plain http inside an https site)." };
  if (!template.includes("{id}")) return { ok: false, error: "The URL must contain {id} where the anime id goes." };
  try {
    new URL(buildCustomUrl({ urlTemplate: template, subValue: "sub", dubValue: "dub" }, "1", "1", "sub"));
  } catch {
    return { ok: false, error: "That doesn't look like a valid URL." };
  }

  const idType = s.idType === "anilist" ? "anilist" : s.idType === "mal" ? "mal" : null;
  if (!idType) return { ok: false, error: "Choose whether the server uses MyAnimeList or AniList ids." };

  const subValue = String(s.subValue ?? "sub").trim();
  const dubValue = String(s.dubValue ?? "dub").trim();
  if (!VALUE_RE.test(subValue) || !VALUE_RE.test(dubValue)) return { ok: false, error: "Sub/Dub values: up to 20 characters — letters, numbers, . _ - only." };

  const note = String(s.note ?? "").trim().slice(0, 60);
  const id = typeof s.id === "string" && /^[A-Za-z0-9_-]{4,40}$/.test(s.id) ? s.id : `cs${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { ok: true, value: { id, name, urlTemplate: template, idType, subValue, dubValue, ...(note ? { note } : {}) } };
}
