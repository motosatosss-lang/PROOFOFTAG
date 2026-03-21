import type { WebMention } from "@/lib/types";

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
 * Search DuckDuckGo Instant Answer API (free, no key).
 */
async function searchDuckDuckGo(query: string): Promise<WebMention[]> {
  try {
    const res = await fetchWithTimeout(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`,
      { headers: { "User-Agent": "OSINT-Scanner-Educational" } }
    );

    if (!res.ok) return [];
    const data = await res.json();
    const mentions: WebMention[] = [];

    if (data.Abstract) {
      mentions.push({
        url: data.AbstractURL || "",
        title: data.Heading || "DuckDuckGo Result",
        snippet: data.Abstract,
        source: "DuckDuckGo",
      });
    }

    if (data.RelatedTopics) {
      for (const topic of (data.RelatedTopics as Array<Record<string, unknown>>).slice(0, 5)) {
        if (topic.Text && topic.FirstURL) {
          mentions.push({
            url: topic.FirstURL as string,
            title: (topic.Text as string).slice(0, 100),
            snippet: topic.Text as string,
            source: "DuckDuckGo",
          });
        }
      }
    }

    return mentions;
  } catch {
    return [];
  }
}

/**
 * Search Wayback Machine CDX API for archived pages.
 */
async function searchWaybackMachine(query: string): Promise<WebMention[]> {
  try {
    const res = await fetchWithTimeout(
      `https://web.archive.org/cdx/search/cdx?url=*${encodeURIComponent(query)}*&output=json&limit=10&fl=timestamp,original,statuscode&filter=statuscode:200`,
      { headers: { "User-Agent": "OSINT-Scanner-Educational" } }
    );

    if (!res.ok) return [];
    const data = (await res.json()) as string[][];
    if (!data || data.length <= 1) return [];

    return data.slice(1, 6).map((entry) => ({
      url: `https://web.archive.org/web/${entry[0]}/${entry[1]}`,
      title: `Archived: ${entry[1]}`,
      snippet: `Page archived on ${entry[0].slice(0, 4)}-${entry[0].slice(4, 6)}-${entry[0].slice(6, 8)}`,
      source: "Wayback Machine",
      date: `${entry[0].slice(0, 4)}-${entry[0].slice(4, 6)}-${entry[0].slice(6, 8)}`,
    }));
  } catch {
    return [];
  }
}

/**
 * Search using SerpAPI (optional, requires key).
 */
async function searchSerpApi(query: string): Promise<WebMention[]> {
  const apiKey = process.env.SERP_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetchWithTimeout(
      `https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${apiKey}&num=10`,
      { headers: { "User-Agent": "OSINT-Scanner-Educational" } }
    );

    if (!res.ok) return [];
    const data = await res.json();

    if (!data.organic_results) return [];
    return (data.organic_results as Array<Record<string, string>>).slice(0, 10).map((r) => ({
      url: r.link,
      title: r.title,
      snippet: r.snippet || "",
      source: "Google (via SerpAPI)",
    }));
  } catch {
    return [];
  }
}

export async function searchWeb(
  query: string,
  depth: "quick" | "standard" | "deep" = "standard"
): Promise<WebMention[]> {
  const searches: Promise<WebMention[]>[] = [searchDuckDuckGo(query)];

  if (depth !== "quick") {
    searches.push(searchWaybackMachine(query));
  }

  if (depth === "deep") {
    searches.push(searchSerpApi(query));
  }

  const results = await Promise.allSettled(searches);
  const mentions: WebMention[] = [];

  for (const result of results) {
    if (result.status === "fulfilled") {
      mentions.push(...result.value);
    }
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  return mentions.filter((m) => {
    if (seen.has(m.url)) return false;
    seen.add(m.url);
    return true;
  });
}
