// Vercel Blob token helper. A very common cause of the Blob API answering
// "Cannot get token from authorization header or cookie" is an env var that
// was pasted with quotes, spaces, or the whole `KEY=value` line.
export function getBlobToken(): string | undefined {
  let raw = process.env.BLOB_READ_WRITE_TOKEN;
  if (!raw) return undefined;
  raw = raw.trim().replace(/^BLOB_READ_WRITE_TOKEN\s*=\s*/i, "").replace(/^["']|["']$/g, "").trim();
  return raw || undefined;
}

export function describeBlobToken(): { present: boolean; looksValid: boolean; hint?: string } {
  const raw = process.env.BLOB_READ_WRITE_TOKEN;
  if (!raw) return { present: false, looksValid: false, hint: "BLOB_READ_WRITE_TOKEN is not set for this deployment. Add it in Vercel → Settings → Environment Variables, then redeploy." };
  const cleaned = getBlobToken();
  if (!cleaned || !/^vercel_blob_rw_[A-Za-z0-9]+_[A-Za-z0-9]+/.test(cleaned)) {
    return { present: true, looksValid: false, hint: "BLOB_READ_WRITE_TOKEN doesn't look like a read/write token (should start with vercel_blob_rw_). Copy it again from your Blob store's .env.local tab." };
  }
  const changed = raw !== cleaned;
  return { present: true, looksValid: true, hint: changed ? "The token had stray quotes/spaces — they are ignored automatically, but you can re-paste it cleanly." : undefined };
}
