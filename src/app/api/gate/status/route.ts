import { NextRequest, NextResponse } from "next/server";
import { getConfig, isGateCookieValid } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

// Tells the entrance overlay whether this visitor is already let in, and who
// (if anyone) should be greeting them.
export async function GET(request: NextRequest) {
  const [unlocked, config] = await Promise.all([isGateCookieValid(request.cookies.get("hevan_gate")?.value), getConfig()]);
  const girl = config.adminGirl.enabled && config.adminGirl.character ? config.adminGirl.character : null;
  return NextResponse.json({ unlocked, girl });
}
