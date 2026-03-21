import { NextRequest } from "next/server";
import { sanitizeInput, detectInputType, normalizeUsername } from "@/lib/utils/sanitizer";
import { checkRateLimit } from "@/lib/utils/rate-limiter";
import { getCached, setCache } from "@/lib/utils/cache";
import { checkSocialProfiles } from "@/lib/osint-engines/social-checker";
import { checkBreaches } from "@/lib/osint-engines/breach-checker";
import { searchWeb } from "@/lib/osint-engines/web-scraper";
import { resolveMetadata } from "@/lib/osint-engines/metadata-resolver";
import { generateUsernameVariations } from "@/lib/osint-engines/username-enumerator";
import { getDemoResults } from "@/lib/demo-data";
import type { SearchResults, ScanDepth, RiskLevel } from "@/lib/types";

function calculateExposureScore(results: Partial<SearchResults>): number {
  let score = 0;
  const socialFound = results.social?.filter((s) => s.exists).length || 0;
  score += Math.min(socialFound * 8, 40);
  const breachCount = results.breaches?.length || 0;
  score += Math.min(breachCount * 10, 30);
  const criticalBreaches = results.breaches?.filter((b) => b.severity === "critical").length || 0;
  score += criticalBreaches * 5;
  const mentionCount = results.webMentions?.length || 0;
  score += Math.min(mentionCount * 3, 15);
  const metadataCount = results.metadata?.length || 0;
  score += Math.min(metadataCount * 5, 15);
  return Math.min(score, 100);
}

function calculateRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

function generateRecommendations(results: Partial<SearchResults>): string[] {
  const recs: string[] = [];
  if ((results.breaches?.length || 0) > 0) {
    recs.push("Change passwords for all accounts found in data breaches");
    recs.push("Enable two-factor authentication (2FA) on all accounts");
  }
  const socialFound = results.social?.filter((s) => s.exists).length || 0;
  if (socialFound > 5) {
    recs.push("Review privacy settings on all social media accounts");
    recs.push("Consider deleting inactive accounts to reduce your attack surface");
  }
  if ((results.webMentions?.length || 0) > 3) {
    recs.push("Set up alerts for your name/email to monitor new mentions");
  }
  if (results.metadata?.some((m) => m.type === "gravatar")) {
    recs.push("Review your Gravatar profile for exposed personal information");
  }
  recs.push("Use unique email aliases for different services");
  recs.push("Use a password manager to generate unique passwords");
  recs.push("Request data removal from people-search sites (GDPR/CCPA)");
  return recs;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const depth = (searchParams.get("depth") || "standard") as ScanDepth;
  const demo = searchParams.get("demo") === "true" || process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (!query) {
    return Response.json({ error: "Query parameter 'q' is required" }, { status: 400 });
  }

  const sanitized = sanitizeInput(query);
  if (!sanitized) {
    return Response.json({ error: "Invalid query" }, { status: 400 });
  }

  // Demo mode
  if (demo) {
    return Response.json(getDemoResults(sanitized));
  }

  // Rate limiting
  const ip = request.headers.get("x-forwarded-for") || "anonymous";
  const rateLimit = checkRateLimit(ip);
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Try again later.", resetAt: rateLimit.resetAt },
      { status: 429, headers: { "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": String(rateLimit.resetAt) } }
    );
  }

  // Check cache
  const cacheKey = `search:${sanitized}:${depth}`;
  const cached = getCached<SearchResults>(cacheKey);
  if (cached) {
    return Response.json(cached);
  }

  const inputType = detectInputType(sanitized);
  const searchQuery = inputType === "username" ? normalizeUsername(sanitized) : sanitized;
  const modulesCompleted: string[] = [];
  const modulesFailed: string[] = [];

  // Run all modules in parallel
  const [socialResult, breachResult, webResult, metadataResult] = await Promise.allSettled([
    checkSocialProfiles(searchQuery, depth),
    checkBreaches(searchQuery),
    searchWeb(searchQuery, depth),
    resolveMetadata(searchQuery, inputType),
  ]);

  const social = socialResult.status === "fulfilled" ? socialResult.value : [];
  socialResult.status === "fulfilled" ? modulesCompleted.push("social") : modulesFailed.push("social");

  const breaches = breachResult.status === "fulfilled" ? breachResult.value : [];
  breachResult.status === "fulfilled" ? modulesCompleted.push("breaches") : modulesFailed.push("breaches");

  const webMentions = webResult.status === "fulfilled" ? webResult.value : [];
  webResult.status === "fulfilled" ? modulesCompleted.push("webMentions") : modulesFailed.push("webMentions");

  const metadata = metadataResult.status === "fulfilled" ? metadataResult.value : [];
  metadataResult.status === "fulfilled" ? modulesCompleted.push("metadata") : modulesFailed.push("metadata");

  const usernameVariations = inputType === "name" ? generateUsernameVariations(searchQuery) : undefined;

  const partialResults: Partial<SearchResults> = { social, breaches, webMentions, metadata };
  const exposureScore = calculateExposureScore(partialResults);

  const results: SearchResults = {
    query: sanitized,
    inputType,
    scanDepth: depth,
    timestamp: Date.now(),
    exposureScore,
    riskLevel: calculateRiskLevel(exposureScore),
    social,
    breaches,
    webMentions,
    metadata,
    usernameVariations,
    recommendations: generateRecommendations(partialResults),
    modulesCompleted,
    modulesFailed,
  };

  setCache(cacheKey, results);
  return Response.json(results, {
    headers: {
      "X-RateLimit-Remaining": String(rateLimit.remaining),
    },
  });
}
