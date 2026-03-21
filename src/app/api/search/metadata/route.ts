import { NextRequest } from "next/server";
import { sanitizeInput, detectInputType } from "@/lib/utils/sanitizer";
import { resolveMetadata } from "@/lib/osint-engines/metadata-resolver";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query) {
    return Response.json({ error: "Query parameter 'q' is required" }, { status: 400 });
  }

  const sanitized = sanitizeInput(query);
  const inputType = detectInputType(sanitized);
  const results = await resolveMetadata(sanitized, inputType);
  return Response.json({ results });
}
