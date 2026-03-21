import { NextRequest } from "next/server";
import { sanitizeInput } from "@/lib/utils/sanitizer";
import { checkBreaches } from "@/lib/osint-engines/breach-checker";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query) {
    return Response.json({ error: "Query parameter 'q' is required" }, { status: 400 });
  }

  const sanitized = sanitizeInput(query);
  const results = await checkBreaches(sanitized);
  return Response.json({ results });
}
