import { NextRequest, NextResponse } from "next/server";
import { checkAdminCode } from "@/lib/siteConfig";
import { describeBlobToken, getBlobToken } from "@/lib/blobToken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public, booleans only: lets the admin page pick direct Blob uploads in
// production and local disk in development.
export async function GET() {
  const token = describeBlobToken();
  return NextResponse.json({
    blob: token.present,
    tokenLooksValid: token.looksValid,
    hint: token.hint,
    kv: !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN),
  });
}

// Admin-only storage self-test. Runs the same two steps a browser upload
// uses and reports exactly which one fails.
export async function POST(request: NextRequest) {
  const { code } = await request.json().catch(() => ({ code: undefined }));
  if (!(await checkAdminCode(code))) return NextResponse.json({ error: "Invalid admin code" }, { status: 401 });

  const token = getBlobToken();
  const steps: { name: string; ok: boolean; detail?: string }[] = [];
  if (!token) {
    return NextResponse.json({ ok: false, steps: [{ name: "Token present", ok: false, detail: describeBlobToken().hint }] });
  }
  steps.push({ name: "Token present", ok: true });

  const { put, del } = await import("@vercel/blob");
  const path = `hevan/healthcheck-${Date.now()}.txt`;
  try {
    const blob = await put(path, "ok", { access: "public", addRandomSuffix: true, contentType: "text/plain", token });
    steps.push({ name: "Server write (read/write token)", ok: true });
    await del(blob.url, { token }).catch(() => undefined);
  } catch (e) {
    steps.push({ name: "Server write (read/write token)", ok: false, detail: (e as Error).message });
    return NextResponse.json({ ok: false, steps });
  }

  try {
    const client = (await import("@vercel/blob/client")) as unknown as Record<string, unknown>;
    const gen = client.generateClientTokenFromReadWriteToken as ((o: Record<string, unknown>) => Promise<string>) | undefined;
    if (!gen) throw new Error("This @vercel/blob version can't mint client tokens — upgrade @vercel/blob.");
    const clientToken = await gen({ pathname: path, token, allowedContentTypes: ["text/plain"], addRandomSuffix: true });
    const blob = await put(path, "ok", { access: "public", addRandomSuffix: true, contentType: "text/plain", token: clientToken });
    steps.push({ name: "Browser-style upload (client token)", ok: true });
    await del(blob.url, { token }).catch(() => undefined);
  } catch (e) {
    steps.push({ name: "Browser-style upload (client token)", ok: false, detail: (e as Error).message });
    return NextResponse.json({ ok: false, steps });
  }
  return NextResponse.json({ ok: true, steps });
}
