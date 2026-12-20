// Brute-force protection for the code prompts. Uses Vercel KV when it's
// configured (shared across serverless instances), otherwise in-memory
// (per instance — good enough for local development).
const memory = new Map<string, { count: number; resetAt: number }>();

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function rateLimit(key: string, limit = 8, windowSec = 600): Promise<{ ok: boolean; retryAfter: number }> {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      const { createClient } = await import("@vercel/kv");
      const kv = createClient({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN });
      const k = `hevan:rl:${key}`;
      const count = await kv.incr(k);
      if (count === 1) await kv.expire(k, windowSec);
      if (count > limit) return { ok: false, retryAfter: Math.max(1, await kv.ttl(k)) };
      return { ok: true, retryAfter: 0 };
    } catch {
      /* fall back to memory */
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt < now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > limit) return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  return { ok: true, retryAfter: 0 };
}
