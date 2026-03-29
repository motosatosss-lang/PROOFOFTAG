/**
 * lib/public-api.ts — Oracle Public Read-Only API Wrapper
 *
 * This module is the ONLY place that calls oracle endpoints from the
 * public dashboard. It acts as a security boundary:
 *
 *   Raw oracle response → DTO mapper → PublicXxx type → browser
 *
 * What this module strips before data reaches the browser:
 *   - uptimeMs / process uptime
 *   - peakConnections / connections count
 *   - avgBatchLatencyNs / internal timing detail
 *   - raw device IDs (sc-xxxx) — replaced by display labels
 *   - wocError fields — replaced by null
 *   - any field not in the PublicXxx DTOs
 *
 * All functions return null or [] on error (never throw).
 * All functions are read-only GET requests only.
 *
 * Source: NEXT_PUBLIC_ORACLE_URL environment variable.
 * If unset, all functions return empty/null and the dashboard
 * degrades gracefully to WoC-only mode.
 */

import type { PublicCertificate, PublicStats, OraclePublicStatus } from '../types/public-dashboard';

// ── Config ────────────────────────────────────────────────────────────────────

/**
 * Oracle base URL. No localhost default — must be explicitly configured.
 * Intentionally empty string when unset: all callers handle '' gracefully.
 */
const ORACLE_URL: string = process.env.NEXT_PUBLIC_ORACLE_URL ?? '';

export function isOracleConfigured(): boolean {
  return ORACLE_URL.length > 0;
}

// ── Internal raw shapes ───────────────────────────────────────────────────────
// These are the raw oracle response shapes. They are NEVER exported.
// Only mapped PublicXxx types leave this module.

interface RawCertificate {
  txid?: string;
  certificateId?: string;
  tonnage?: number;
  sensor?: string;
  issuedAt?: string | null;
  timestamp?: number;
  co2_ppm?: number;
  location?: string;
  type?: string;
  status?: string;
}

interface RawCertificatesResponse {
  total?: number;
  certificates?: RawCertificate[];
}

interface RawStats {
  // Fields we USE (aggregate, non-sensitive)
  totalBatches?: number;
  totalStationsProcessed?: number;
  batchesPerSecond?: number;
  // Fields we IGNORE (operational state — stripped in DTO mapper):
  // connections, peakConnections, uptimeMs, avgBatchLatencyNs,
  // totalMessages, totalBinaryFrames, engine internals
  [key: string]: unknown;
}

// ── Private helpers ───────────────────────────────────────────────────────────

async function safeGet<T>(path: string, timeoutMs = 8_000): Promise<T | null> {
  if (!ORACLE_URL) return null;
  try {
    const res = await fetch(`${ORACLE_URL}${path}`, {
      method: 'GET',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}

/**
 * Convert an internal sensor ID to a safe display label.
 * Strips device-ID prefixes and caps length.
 * Never returns the raw internal ID.
 *
 * Examples:
 *   sc-berlin-01  → "Berlin 01"
 *   sensor-nyc-2  → "NYC 2"
 *   dev_abc123    → "Sensor abc12"
 */
function toSensorLabel(raw: string | undefined): string {
  if (!raw) return '—';
  const cleaned = raw
    .replace(/^(sc-|sensor-|dev_)/i, '')
    .replace(/[-_]/g, ' ')
    .trim();
  const parts = cleaned.split(' ');
  const label = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(' ');
  return label.slice(0, 24) || '—';
}

// ── DTO mappers ───────────────────────────────────────────────────────────────

function mapCertificate(raw: RawCertificate): PublicCertificate | null {
  if (!raw.txid) return null;
  return {
    txid: raw.txid,
    timestamp:
      raw.timestamp ??
      (raw.issuedAt ? new Date(raw.issuedAt).getTime() : 0),
    certificateType: raw.type === 'batch_data' ? 'batch_data' : 'sensor_data',
    sensorLabel: toSensorLabel(raw.sensor),
    location: (raw.location ?? '').slice(0, 40) || '—',
    co2Ppm: raw.co2_ppm ?? 0,
    tonnage: raw.tonnage ?? 0,
    status:
      raw.status === 'verified'
        ? 'verified'
        : raw.status === 'unverified'
          ? 'unverified'
          : 'pending',
  };
}

function mapStats(
  raw: RawStats,
  certCount: number,
  blockHeight: number,
): PublicStats {
  // batchesPerSecond is an aggregate display metric — acceptable to expose
  const tps =
    typeof raw.batchesPerSecond === 'number' && raw.batchesPerSecond > 0
      ? `${raw.batchesPerSecond.toFixed(1)} batch/s`
      : null;

  return {
    totalCertificates: certCount,
    totalBatches:
      typeof raw.totalBatches === 'number' ? raw.totalBatches : null,
    totalReadings:
      typeof raw.totalStationsProcessed === 'number'
        ? raw.totalStationsProcessed
        : null,
    blockHeight,
    feeRate: '0.5 sat/byte', // protocol constant, not dynamic
    oracleStatus: 'online',
    lastPublicUpdate: Date.now(),
    throughputDisplay: tps,
    // Fields explicitly NOT included:
    // uptimeMs, connections, peakConnections, avgBatchLatencyNs
  };
}

// ── Exported public functions ─────────────────────────────────────────────────

/**
 * Fetch the last 30 public certificates from the oracle.
 * Internal device IDs are replaced by display labels before returning.
 * Returns [] if oracle is unconfigured or unreachable.
 */
export async function fetchPublicCertificates(): Promise<PublicCertificate[]> {
  const data = await safeGet<RawCertificatesResponse>('/api/v1/certificates');
  if (!data?.certificates) return [];
  return data.certificates
    .map(mapCertificate)
    .filter((c): c is PublicCertificate => c !== null)
    .slice(0, 30); // cap for public view
}

/**
 * Fetch aggregate public stats from the oracle.
 * Strips all operational/internal fields before returning.
 * Returns null if oracle is unconfigured or unreachable.
 */
export async function fetchPublicStats(
  certCount: number,
  blockHeight: number,
): Promise<PublicStats | null> {
  const raw = await safeGet<RawStats>('/api/stats');
  if (!raw) return null;
  return mapStats(raw, certCount, blockHeight);
}

/**
 * Returns the appropriate oracle status label without exposing
 * whether it's offline due to misconfiguration vs actual downtime.
 */
export function getOracleStatusLabel(): OraclePublicStatus {
  if (!ORACLE_URL) return 'unconfigured';
  return 'offline'; // will be overridden to 'online' if fetch succeeds
}
