import type { BreachResult } from "@/lib/types";

const TIMEOUT = parseInt(process.env.SCAN_TIMEOUT || "30000", 10);

async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Check Have I Been Pwned API (requires API key).
 */
async function checkHIBP(email: string): Promise<BreachResult[]> {
  const apiKey = process.env.HIBP_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetchWithTimeout(
      `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
      {
        headers: {
          "hibp-api-key": apiKey,
          "User-Agent": "OSINT-Scanner-Educational",
        },
      }
    );

    if (res.status === 404) return [];
    if (!res.ok) return [];

    const data = await res.json();
    return (data as Array<Record<string, unknown>>).map((breach) => ({
      source: breach.Name as string,
      breachDate: breach.BreachDate as string,
      dataExposed: breach.DataClasses as string[],
      severity: categorizeSeverity(breach.DataClasses as string[]),
      recordCount: breach.PwnCount as number,
      description: breach.Description as string,
    }));
  } catch {
    return [];
  }
}

/**
 * Check breach data via public breach directories.
 * This uses a simulated check when no API key is available.
 */
async function checkPublicBreachDirectories(query: string): Promise<BreachResult[]> {
  const results: BreachResult[] = [];

  // Check breach directory via public lookup
  try {
    const res = await fetchWithTimeout(
      `https://breachdirectory.org/api/search?query=${encodeURIComponent(query)}`,
      {
        headers: { "User-Agent": "OSINT-Scanner-Educational" },
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.result)) {
        for (const entry of data.result.slice(0, 10)) {
          results.push({
            source: entry.source || "Unknown",
            breachDate: entry.date || "Unknown",
            dataExposed: entry.fields || ["email", "password"],
            severity: "high",
            description: `Data found in ${entry.source || "public"} breach database`,
          });
        }
      }
    }
  } catch {
    // Service unavailable, continue silently
  }

  return results;
}

function categorizeSeverity(dataClasses: string[]): BreachResult["severity"] {
  const critical = ["Passwords", "Credit cards", "Bank account numbers", "Social security numbers"];
  const high = ["Email addresses", "Phone numbers", "Physical addresses", "IP addresses"];

  if (dataClasses.some((d) => critical.includes(d))) return "critical";
  if (dataClasses.some((d) => high.includes(d))) return "high";
  if (dataClasses.length > 3) return "medium";
  return "low";
}

export async function checkBreaches(query: string): Promise<BreachResult[]> {
  const [hibpResults, publicResults] = await Promise.allSettled([
    checkHIBP(query),
    checkPublicBreachDirectories(query),
  ]);

  const results: BreachResult[] = [];
  if (hibpResults.status === "fulfilled") results.push(...hibpResults.value);
  if (publicResults.status === "fulfilled") results.push(...publicResults.value);

  // Sort by severity
  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  results.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return results;
}
