/**
 * lib/woc.ts — WhatsOnChain Public API Wrapper
 *
 * READ-ONLY. No auth. No private keys. No mutation.
 * All data comes from the public WoC REST API:
 * https://api.whatsonchain.com/v1/bsv/main
 *
 * Security notes:
 * - No API key required or used
 * - Only GET requests
 * - Timeouts enforced on every call
 * - All errors swallowed; callers receive null on failure
 * - No internal oracle data passes through this module
 */

import type { PublicNetworkStatus, PublicVerifyResult } from '../types/public-dashboard';

const WOC_BASE = 'https://api.whatsonchain.com/v1/bsv/main';
const DEFAULT_TIMEOUT_MS = 8_000;
const VERIFY_TIMEOUT_MS = 10_000;

// ── Internal WoC shapes (not exported — only mapped types leave this module) ──

interface WocChainInfo {
  blocks: number;
  headers: number;
  bestblockhash: string;
}

interface WocTxOutput {
  value: number;
  n: number;
  scriptPubKey: {
    type: string;
    hex: string;
    asm: string;
  };
}

interface WocTx {
  txid: string;
  size: number;
  confirmations: number;
  blockheight: number;
  time: number;
  vout: WocTxOutput[];
}

// ── Private helpers ───────────────────────────────────────────────────────────

async function wocGet<T>(path: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T | null> {
  try {
    const res = await fetch(`${WOC_BASE}${path}`, {
      method: 'GET',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    // Network errors, timeouts, JSON parse errors — all return null gracefully
    return null;
  }
}

/**
 * 'carbonchain' encoded as ASCII hex.
 * Used to detect the CarbonChain MAP protocol marker in OP_RETURN outputs.
 * Hex: 63 61 72 62 6f 6e 63 68 61 69 6e
 */
const CARBONCHAIN_HEX_MARKER = '636172626f6e636861696e';

function detectCarbonchainMarker(vout: WocTxOutput[]): boolean {
  if (!Array.isArray(vout)) return false;
  return vout.some(
    (o) =>
      o.scriptPubKey?.type === 'nulldata' &&
      typeof o.scriptPubKey.hex === 'string' &&
      o.scriptPubKey.hex.toLowerCase().includes(CARBONCHAIN_HEX_MARKER),
  );
}

function buildDisclaimer(txid: string, markerFound: boolean): string {
  const presence = markerFound
    ? 'contains the CarbonChain protocol marker (MAP app=carbonchain) in OP_RETURN'
    : 'does NOT contain the CarbonChain protocol marker';
  return (
    `Transaction ${txid.slice(0, 8)}… exists on the BSV mainnet and ${presence}. ` +
    'On-chain presence confirms immutability, not full semantic validation of off-chain ' +
    'sensor data or certificate issuance. For complete protocol verification use /verify.'
  );
}

// ── Exported public functions ─────────────────────────────────────────────────

/**
 * Fetch current BSV mainnet block height from WoC.
 * No secrets, no auth, fully public.
 */
export async function getNetworkStatus(): Promise<PublicNetworkStatus> {
  const info = await wocGet<WocChainInfo>('/chain/info');
  const blockHeight = info?.blocks ?? 0;
  return {
    blockHeight,
    online: blockHeight > 0,
    source: 'whatsonchain',
  };
}

/**
 * Verify a TXID directly against WoC.
 *
 * Returns a PublicVerifyResult with explicit, honest fields:
 *   - txExists: boolean
 *   - carbonchainMarkerDetected: boolean (not "verified" — it's a marker check)
 *   - confirmations / blockHeight / size (factual on-chain data)
 *   - disclaimer: explains exactly what this proves
 *
 * Returns null if the TX is not found on WoC.
 */
export async function verifyTxOnWoC(txid: string): Promise<PublicVerifyResult | null> {
  const tx = await wocGet<WocTx>(`/tx/${txid}`, VERIFY_TIMEOUT_MS);
  if (!tx) return null;

  const markerFound = detectCarbonchainMarker(tx.vout ?? []);

  return {
    txid: tx.txid,
    txExists: true,
    carbonchainMarkerDetected: markerFound,
    confirmations: tx.confirmations ?? 0,
    blockHeight: (tx.blockheight ?? 0) > 0 ? tx.blockheight : null,
    txSizeBytes: tx.size ?? 0,
    timestampMs: tx.time ? tx.time * 1000 : null,
    disclaimer: buildDisclaimer(tx.txid, markerFound),
  };
}
