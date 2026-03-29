/**
 * PUBLIC DASHBOARD — Minimal Public DTOs
 *
 * These types define the ONLY data contract between the oracle/WoC
 * and the public browser. Nothing outside these types should reach
 * the dashboard page or its components.
 *
 * Excluded by design:
 *   - wallet addresses / WIF / seeds
 *   - internal device IDs (raw sc-xxxx)
 *   - process uptime, PIDs, worker names
 *   - provider names, routing internals
 *   - UTXO counts, balance, fee budgets
 *   - connection counts, cache sizes
 *   - queue depth, retry state, mission state
 *   - benchmark timings beyond display-level TPS
 */

// ── Network ──────────────────────────────────────────────────────────────────

export interface PublicNetworkStatus {
  blockHeight: number;
  online: boolean;
  /** Always 'whatsonchain' — source is pinned and auditable */
  source: 'whatsonchain';
}

// ── Certificates ─────────────────────────────────────────────────────────────

export type CertificateType = 'sensor_data' | 'batch_data';
export type CertificateStatus = 'verified' | 'unverified' | 'pending';

export interface PublicCertificate {
  txid: string;
  timestamp: number;
  certificateType: CertificateType;
  /**
   * Human-readable label derived from the sensor ID.
   * Internal device IDs (sc-xxxx) are NOT passed through.
   */
  sensorLabel: string;
  location: string;
  co2Ppm: number;
  tonnage: number;
  status: CertificateStatus;
}

// ── Aggregate Stats ───────────────────────────────────────────────────────────

export type OraclePublicStatus = 'online' | 'offline' | 'unconfigured';

export interface PublicStats {
  totalCertificates: number | null;
  totalBatches: number | null;
  totalReadings: number | null;
  blockHeight: number;
  /** Static protocol constant — not dynamic oracle state */
  feeRate: string;
  oracleStatus: OraclePublicStatus;
  lastPublicUpdate: number;
  /**
   * Optional display-level throughput string.
   * Null when not available or when it could reveal sensitive ops state.
   * Example: "63.1 batch/s"
   */
  throughputDisplay: string | null;
}

// ── Verification ─────────────────────────────────────────────────────────────

export interface PublicVerifyResult {
  txid: string;
  txExists: boolean;
  carbonchainMarkerDetected: boolean;
  confirmations: number;
  /** Null = mempool or not confirmed */
  blockHeight: number | null;
  txSizeBytes: number;
  /** Null = time not available from WoC */
  timestampMs: number | null;
  /**
   * Explicit, honest disclaimer shown to the user.
   * Must never claim more than what WoC proves.
   */
  disclaimer: string;
}

// ── Page State ────────────────────────────────────────────────────────────────

export type DashboardLoadState = 'loading' | 'ready' | 'degraded';
