import { NextRequest } from "next/server";
import { sanitizeInput } from "@/lib/utils/sanitizer";
import { searchWeb } from "@/lib/osint-engines/web-scraper";
import type { ScanDepth } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const depth = (searchParams.get("depth") || "standard") as ScanDepth;

  if (!query) {
    return Response.json({ error: "Query parameter 'q' is required" }, { status: 400 });
  }

  const sanitized = sanitizeInput(query);
  const results = await searchWeb(sanitized, depth);
  return Response.json({ results });
}
