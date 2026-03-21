import type { MetadataResult } from "@/lib/types";
import { createHash } from "crypto";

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
 * Check Gravatar profile by email hash.
 */
async function checkGravatar(email: string): Promise<MetadataResult | null> {
  try {
    const hash = createHash("md5").update(email.trim().toLowerCase()).digest("hex");
    const res = await fetchWithTimeout(`https://en.gravatar.com/${hash}.json`);
    if (!res.ok) return null;

    const data = await res.json();
    const profile = data.entry?.[0];
    if (!profile) return null;

    return {
      type: "gravatar",
      title: "Gravatar Profile",
      data: {
        displayName: profile.displayName,
        aboutMe: profile.aboutMe,
        currentLocation: profile.currentLocation,
        profileUrl: profile.profileUrl,
        thumbnailUrl: profile.thumbnailUrl,
        accounts: profile.accounts?.map((a: Record<string, string>) => `${a.shortname}: ${a.url}`).join(", "),
      },
      source: "gravatar.com",
    };
  } catch {
    return null;
  }
}

/**
 * Search PGP keyservers for public keys.
 */
async function checkPGPKeys(query: string): Promise<MetadataResult | null> {
  try {
    const res = await fetchWithTimeout(
      `https://keys.openpgp.org/vks/v1/by-email/${encodeURIComponent(query)}`,
      { headers: { Accept: "application/json" } }
    );
    if (res.ok) {
      return {
        type: "pgp",
        title: "PGP Public Key Found",
        data: {
          email: query,
          keyserver: "keys.openpgp.org",
          found: "true",
          lookupUrl: `https://keys.openpgp.org/search?q=${encodeURIComponent(query)}`,
        },
        source: "keys.openpgp.org",
      };
    }
  } catch {
    // Key not found or server error
  }

  try {
    const res = await fetchWithTimeout(
      `https://keyserver.ubuntu.com/pks/lookup?search=${encodeURIComponent(query)}&op=index&options=mr`
    );
    if (res.ok) {
      const text = await res.text();
      if (text.includes("pub:")) {
        return {
          type: "pgp",
          title: "PGP Public Key Found",
          data: {
            email: query,
            keyserver: "keyserver.ubuntu.com",
            found: "true",
            lookupUrl: `https://keyserver.ubuntu.com/pks/lookup?search=${encodeURIComponent(query)}&op=index`,
          },
          source: "keyserver.ubuntu.com",
        };
      }
    }
  } catch {
    // Continue silently
  }

  return null;
}

/**
 * Search OpenCorporates for company registrations.
 */
async function checkOpenCorporates(name: string): Promise<MetadataResult[]> {
  const apiKey = process.env.OPENCORPORATES_API_KEY;
  const baseUrl = "https://api.opencorporates.com/v0.4";
  const url = apiKey
    ? `${baseUrl}/officers/search?q=${encodeURIComponent(name)}&api_token=${apiKey}`
    : `${baseUrl}/officers/search?q=${encodeURIComponent(name)}`;

  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();

    if (!data.results?.officers) return [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data.results.officers as any[])
      .slice(0, 5)
      .map((o: any) => ({
        type: "corporate" as const,
        title: `Corporate Record: ${o.officer?.name}`,
        data: {
          name: o.officer?.name,
          position: o.officer?.position,
          company: o.officer?.company?.name,
          companyNumber: o.officer?.company?.company_number,
          jurisdiction: o.officer?.company?.jurisdiction_code,
          startDate: o.officer?.start_date,
          opencorporatesUrl: o.officer?.opencorporates_url,
        },
        source: "OpenCorporates",
      }));
  } catch {
    return [];
  }
}

/**
 * WHOIS lookup via WhoisXML API (optional).
 */
async function checkWhois(domain: string): Promise<MetadataResult | null> {
  const apiKey = process.env.WHOIS_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetchWithTimeout(
      `https://www.whoisxmlapi.com/whoisserver/WhoisService?apiKey=${apiKey}&domainName=${domain}&outputFormat=json`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const record = data.WhoisRecord;
    if (!record) return null;

    return {
      type: "whois",
      title: `WHOIS: ${domain}`,
      data: {
        domainName: record.domainName,
        createdDate: record.createdDate,
        updatedDate: record.updatedDate,
        expiresDate: record.expiresDate,
        registrar: record.registrarName,
        status: record.status,
      },
      source: "WhoisXML API",
    };
  } catch {
    return null;
  }
}

export async function resolveMetadata(
  query: string,
  inputType: string
): Promise<MetadataResult[]> {
  const results: MetadataResult[] = [];
  const promises: Promise<MetadataResult | MetadataResult[] | null>[] = [];

  if (inputType === "email") {
    promises.push(checkGravatar(query));
    promises.push(checkPGPKeys(query));
  }

  if (inputType === "name") {
    promises.push(checkOpenCorporates(query));
  }

  if (inputType === "domain") {
    promises.push(checkWhois(query));
  }

  // Always check PGP for usernames too
  if (inputType === "username") {
    promises.push(checkPGPKeys(query));
  }

  const settled = await Promise.allSettled(promises);
  for (const result of settled) {
    if (result.status === "fulfilled" && result.value) {
      if (Array.isArray(result.value)) {
        results.push(...result.value);
      } else {
        results.push(result.value);
      }
    }
  }

  return results;
}
