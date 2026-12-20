// SERVER ONLY — site settings + credentials.
// Production (KV_REST_API_URL + KV_REST_API_TOKEN set): Vercel KV.
// Local development: data/site-config.json.
import crypto from "crypto";
import { PublicSiteConfig, SiteConfig } from "@/types/siteConfig";

// Key name kept from the old brand so saved settings survive the rename.
const CONFIG_KEY = "z-anime:site-config";

const DEFAULT_VIDEO = {
  url: "/hero-loop.mp4",
  sourceType: "blob" as const,
  trimStart: 0,
  trimEnd: 0,
  muted: true,
  rotate: 0 as const,
  crop: { top: 0, right: 0, bottom: 0, left: 0 },
};

const DEFAULTS: SiteConfig = {
  background: DEFAULT_VIDEO,
  textVideo: { ...DEFAULT_VIDEO, url: "/text-loop.mp4" },
  disabledServers: [],
  customServers: [],
  matureContent: false,
  adminGirl: { enabled: true, character: null },
};

const envAccessCode = () => process.env.GATE_ACCESS_CODE || process.env.ADMIN_ACCESS_CODE || "ZCODE-2026";
const envAdminCode = () => process.env.ADMIN_ACCESS_CODE || process.env.GATE_ACCESS_CODE || "ZCODE-2026";

function normalizeSourceType(sourceType?: string) {
  // Older configs used "upload" for Blob/direct files.
  return sourceType === "upload" ? "blob" : sourceType;
}

function normalize(value?: Partial<SiteConfig> | null): SiteConfig {
  const v = value || {};
  const background = { ...DEFAULTS.background, ...(v.background || {}) };
  const textVideo = { ...DEFAULTS.textVideo, ...(v.textVideo || {}) };
  return {
    // credential fields are carried through exactly as stored — defaults from
    // environment variables are applied at check time, never written back
    accessCode: v.accessCode,
    adminCode: v.adminCode,
    accessHash: v.accessHash,
    adminHash: v.adminHash,
    background: { ...background, sourceType: normalizeSourceType(background.sourceType) as SiteConfig["background"]["sourceType"] },
    textVideo: { ...textVideo, sourceType: normalizeSourceType(textVideo.sourceType) as SiteConfig["textVideo"]["sourceType"] },
    disabledServers: Array.isArray(v.disabledServers) ? v.disabledServers.filter((s) => typeof s === "string") : [],
    customServers: Array.isArray(v.customServers) ? v.customServers : [],
    matureContent: v.matureContent === true,
    adminGirl: {
      enabled: v.adminGirl?.enabled ?? true,
      character: v.adminGirl?.character ?? null,
    },
  };
}

// ── storage ──────────────────────────────────────────────────────────────
const useKv = () => !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

async function kvClient() {
  const { createClient } = await import("@vercel/kv");
  return createClient({ url: process.env.KV_REST_API_URL!, token: process.env.KV_REST_API_TOKEN! });
}

async function localPath() {
  const path = await import("path");
  return path.join(process.cwd(), "data", "site-config.json");
}

async function read(): Promise<SiteConfig> {
  if (useKv()) {
    const kv = await kvClient();
    return normalize(await kv.get<SiteConfig>(CONFIG_KEY));
  }
  try {
    const fs = await import("fs/promises");
    return normalize(JSON.parse(await fs.readFile(await localPath(), "utf-8")));
  } catch {
    return normalize(null);
  }
}

async function write(config: SiteConfig): Promise<void> {
  if (useKv()) {
    const kv = await kvClient();
    await kv.set(CONFIG_KEY, config);
    return;
  }
  const fs = await import("fs/promises");
  await fs.writeFile(await localPath(), JSON.stringify(config, null, 2));
}

export const getConfig = read;

/** The settings that are safe to send to a browser (no credentials). */
export function publicConfig(config: SiteConfig): PublicSiteConfig {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { accessCode, adminCode, accessHash, adminHash, ...safe } = config;
  return safe;
}

export async function updateConfig(
  partial: Partial<Pick<SiteConfig, "background" | "textVideo" | "disabledServers" | "customServers" | "matureContent" | "adminGirl">>
): Promise<SiteConfig> {
  const current = await read();
  const next: SiteConfig = {
    ...current,
    ...(partial.disabledServers ? { disabledServers: partial.disabledServers } : {}),
    ...(partial.customServers ? { customServers: partial.customServers } : {}),
    ...(typeof partial.matureContent === "boolean" ? { matureContent: partial.matureContent } : {}),
    ...(partial.adminGirl ? { adminGirl: partial.adminGirl } : {}),
    background: { ...current.background, ...(partial.background || {}) },
    textVideo: { ...current.textVideo, ...(partial.textVideo || {}) },
  };
  await write(next);
  return next;
}

// ── credentials ──────────────────────────────────────────────────────────
function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest();
}

function safeEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function hashCode(code: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}$${crypto.scryptSync(code, salt, 32).toString("hex")}`;
}

function matches(code: string, hash: string | undefined, legacyPlain: string | undefined, envDefault: string) {
  if (hash) {
    const [salt, expected] = hash.split("$");
    if (!salt || !expected) return false;
    return safeEqual(Buffer.from(crypto.scryptSync(code, salt, 32).toString("hex")), Buffer.from(expected));
  }
  // Digest both sides so the comparison is constant-time regardless of length.
  return safeEqual(sha256(code), sha256(legacyPlain ?? envDefault));
}

export async function checkAccessCode(code: unknown): Promise<boolean> {
  if (typeof code !== "string" || !code) return false;
  const c = await read();
  return matches(code, c.accessHash, c.accessCode, envAccessCode());
}

export async function checkAdminCode(code: unknown): Promise<boolean> {
  if (typeof code !== "string" || !code) return false;
  const c = await read();
  return matches(code, c.adminHash, c.adminCode, envAdminCode());
}

/** Replace the visitor (entrance) code. Old gate cookies stop working immediately. */
export async function setAccessCode(newCode: string): Promise<void> {
  const c = await read();
  await write({ ...c, accessHash: hashCode(newCode), accessCode: undefined });
}

/** Replace the admin-panel code. */
export async function setAdminCode(newCode: string): Promise<void> {
  const c = await read();
  await write({ ...c, adminHash: hashCode(newCode), adminCode: undefined });
}

// ── gate cookie ──────────────────────────────────────────────────────────
// The cookie value is an HMAC tied to the *current* visitor code, so changing
// the code signs every existing visitor out (the old static cookie didn't).
export async function gateToken(): Promise<string> {
  const c = await read();
  const fingerprint = c.accessHash ?? sha256(c.accessCode ?? envAccessCode()).toString("hex");
  const secret = process.env.AUTH_SECRET || process.env.KV_REST_API_TOKEN || process.env.BLOB_READ_WRITE_TOKEN || "hevan-dev-secret";
  return crypto.createHmac("sha256", secret).update(`gate:${fingerprint}`).digest("hex");
}

export async function isGateCookieValid(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  return safeEqual(Buffer.from(value), Buffer.from(await gateToken()));
}
