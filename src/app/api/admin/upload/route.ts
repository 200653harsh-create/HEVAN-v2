import { NextRequest, NextResponse } from "next/server";
import { checkAdminCode } from "@/lib/siteConfig";
import { getBlobToken } from "@/lib/blobToken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Server-side upload: small files only on Vercel (functions can't receive
// bodies over ~4.5 MB). Used automatically as a fallback when the direct
// browser upload fails for a small file, and for local development.
const ALLOWED = ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"];
const VERCEL_LIMIT = 4 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const code = form.get("code");
    const kind = form.get("kind");
    const file = form.get("file");
    if (!(await checkAdminCode(code))) return NextResponse.json({ error: "Invalid admin code" }, { status: 401 });
    if (kind !== "background" && kind !== "text") return NextResponse.json({ error: "Bad kind" }, { status: 400 });
    if (!(file instanceof File)) return NextResponse.json({ error: "No file attached" }, { status: 400 });
    if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Only MP4, WebM, MOV or M4V files are accepted" }, { status: 400 });

    const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    const token = getBlobToken();

    if (token) {
      if (file.size > VERCEL_LIMIT) return NextResponse.json({ error: "Too large for the server route — use the direct upload." }, { status: 413 });
      const { put } = await import("@vercel/blob");
      const blob = await put(`hevan/${kind}-${Date.now()}.${ext}`, file, { access: "public", addRandomSuffix: true, contentType: file.type, token });
      return NextResponse.json({ url: blob.url });
    }
    if (process.env.VERCEL) {
      return NextResponse.json({ error: "Blob storage isn't configured for this deployment (BLOB_READ_WRITE_TOKEN missing). Add it in Vercel and redeploy." }, { status: 501 });
    }

    const fs = await import("fs/promises");
    const path = await import("path");
    const folder = kind === "background" ? "bg-videos" : "text-videos";
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(dir, { recursive: true });
    const name = `${Date.now()}.${ext}`;
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ url: `/uploads/${folder}/${name}` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed" }, { status: 500 });
  }
}
