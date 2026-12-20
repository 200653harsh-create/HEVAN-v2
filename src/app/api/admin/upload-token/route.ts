import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextRequest, NextResponse } from "next/server";
import { checkAdminCode } from "@/lib/siteConfig";
import { getBlobToken } from "@/lib/blobToken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Token exchange for direct browser -> Vercel Blob uploads (the only way
// around Vercel's 4.5 MB request-body limit on functions).
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const json = await handleUpload({
      body,
      request,
      // sanitised: stray quotes/spaces in the env var otherwise produce an
      // unusable client token ("Cannot get token from authorization header")
      token: getBlobToken(),
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let code: unknown;
        try {
          code = JSON.parse(clientPayload || "{}").code;
        } catch {
          code = undefined;
        }
        if (!(await checkAdminCode(code))) throw new Error("Invalid admin code");
        return {
          allowedContentTypes: ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // The browser saves the returned URL via /api/admin/config.
      },
    });
    return NextResponse.json(json);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
