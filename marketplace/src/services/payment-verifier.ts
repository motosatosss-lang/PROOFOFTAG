import { Transaction, P2PKH, PublicKey, PrivateKey, Hash } from '@bsv/sdk';
import type { PaymentVerifyResult } from '../types/index.js';

// ── Constants ────────────────────────────────────────────────

/** Hard cap for base64 payload size (bytes). Anti-DoS: BEEF can grow with chain depth. */
export const MAX_BASE64_PAYLOAD_BYTES = 512 * 1024; // 512 KB

/** BEEF magic: version(uint32 LE) chosen so hex reads '0100beef'. BRC-62. */
const BEEF_MAGIC = '0100beef';

/** AtomicBEEF prefix: 0x01010101 (BRC-95), followed by 32-byte subject txid, then standard BEEF. */
const ATOMIC_BEEF_MAGIC = '01010101';

// ── Split computation ────────────────────────────────────────

export interface VerifyPaymentOpts {
  txHex: string;
  sellerAddress: string;
  platformAddress: string;
  priceSats: number;
  royaltyBps: number;
}

/**
 * Compute the expected seller/platform split.
 * platformShare = floor(price * royaltyBps / 10000)
 * sellerShare   = price - platformShare
 */
export function computeSplit(priceSats: number, royaltyBps: number): { sellerShare: number; platformShare: number } {
  const platformShare = Math.floor((priceSats * royaltyBps) / 10_000);
  const sellerShare = priceSats - platformShare;
  return { sellerShare, platformShare };
}

// ── P2PKH extraction ─────────────────────────────────────────

function extractP2PKHAddress(lockingScript: { toHex: () => string }): string | null {
  const hex = lockingScript.toHex();
  // Standard P2PKH: OP_DUP OP_HASH160 <20bytes> OP_EQUALVERIFY OP_CHECKSIG
  // 76 a9 14 <40hex> 88 ac
  if (hex.length === 50 && hex.startsWith('76a914') && hex.endsWith('88ac')) {
    return hex.slice(6, 46);
  }
  return null;
}

// ── TX output verification ───────────────────────────────────

/**
 * Verify a payment TX has correct outputs for the prompt sale.
 * Accepts raw TX hex (from BRC-29 rawTx or decoded BEEF/AtomicBEEF).
 */
export function verifyPaymentTx(opts: VerifyPaymentOpts): PaymentVerifyResult {
  const { sellerShare, platformShare } = computeSplit(opts.priceSats, opts.royaltyBps);

  let tx: Transaction;
  try {
    tx = Transaction.fromHex(opts.txHex);
  } catch (e) {
    return { valid: false, error: 'invalid_tx_hex', sellerShare: 0, platformShare: 0 };
  }

  if (!tx.outputs || tx.outputs.length < 2) {
    return { valid: false, error: 'insufficient_outputs', sellerShare: 0, platformShare: 0 };
  }

  let sellerPaid = false;
  let platformPaid = false;

  for (const output of tx.outputs) {
    if (!output.lockingScript || output.satoshis === undefined) continue;

    const hash160 = extractP2PKHAddress(output.lockingScript);
    if (!hash160) continue;

    const sats = Number(output.satoshis);

    if (hash160 === opts.sellerAddress && sats >= sellerShare) {
      sellerPaid = true;
    }
    if (hash160 === opts.platformAddress && sats >= platformShare) {
      platformPaid = true;
    }
  }

  if (!sellerPaid) {
    return {
      valid: false,
      error: `seller_output_missing_or_underpaid (expected ${sellerShare} sats)`,
      sellerShare,
      platformShare,
    };
  }

  if (!platformPaid && platformShare > 0) {
    return {
      valid: false,
      error: `platform_output_missing_or_underpaid (expected ${platformShare} sats)`,
      sellerShare,
      platformShare,
    };
  }

  return { valid: true, sellerShare, platformShare };
}

// ── BEEF / AtomicBEEF decoder ────────────────────────────────

/**
 * Decode a base64-encoded BEEF or AtomicBEEF transaction to raw TX hex.
 *
 * Supports three wire formats:
 *   1. Standard BEEF (BRC-62): magic 0100beef at offset 0
 *   2. AtomicBEEF (BRC-95):    magic 01010101 at offset 0, then 32-byte subject txid,
 *                               then standard BEEF structure (0100beef...)
 *   3. Raw TX:                  base64-encoded raw transaction bytes (no BEEF envelope)
 *
 * Anti-DoS: rejects payloads > MAX_BASE64_PAYLOAD_BYTES before decoding.
 */
export function decodeBEEFToTxHex(base64Beef: string): { txHex: string; error?: string } {
  // Anti-DoS: reject oversized payloads before base64 decode
  // base64 encodes 3 bytes → 4 chars, so byte size ≈ len * 3/4
  const estimatedBytes = Math.ceil(base64Beef.length * 3 / 4);
  if (estimatedBytes > MAX_BASE64_PAYLOAD_BYTES) {
    return {
      txHex: '',
      error: `payload_too_large: ${estimatedBytes} bytes exceeds ${MAX_BASE64_PAYLOAD_BYTES} byte limit`,
    };
  }

  try {
    const buffer = Buffer.from(base64Beef, 'base64');
    const hex = buffer.toString('hex');

    // ── AtomicBEEF (BRC-95): 01010101 + 32-byte txid + standard BEEF ──
    if (hex.startsWith(ATOMIC_BEEF_MAGIC)) {
      // Skip: 4 bytes (magic) + 32 bytes (subject txid) = 36 bytes = 72 hex chars
      const innerOffset = 72; // 4 + 32 bytes in hex
      const innerHex = hex.slice(innerOffset);

      if (innerHex.startsWith(BEEF_MAGIC)) {
        // Extract standard BEEF from inside AtomicBEEF
        const innerBuffer = Buffer.from(innerHex, 'hex');
        return parseBEEFBuffer(innerBuffer, innerHex);
      }

      // AtomicBEEF magic detected but inner structure isn't standard BEEF
      // Try to parse the full buffer as a transaction anyway
      return parseBEEFBuffer(buffer, hex);
    }

    // ── Standard BEEF (BRC-62): 0100beef at offset 0 ──
    if (hex.startsWith(BEEF_MAGIC)) {
      return parseBEEFBuffer(buffer, hex);
    }

    // ── Raw transaction (no BEEF envelope) ──
    try {
      Transaction.fromHex(hex);
      return { txHex: hex };
    } catch {
      // Maybe the base64 decoded to a UTF-8 hex string (rare but possible)
      const asString = buffer.toString('utf-8');
      if (/^[0-9a-fA-F]+$/.test(asString)) {
        return { txHex: asString };
      }
      return { txHex: hex }; // Let downstream verification catch the error
    }
  } catch (e: any) {
    return { txHex: '', error: `beef_decode_failed: ${e.message}` };
  }
}

/**
 * Attempt to parse a BEEF buffer using @bsv/sdk's Transaction.fromBEEF,
 * with fallback to returning raw hex for downstream verification.
 */
function parseBEEFBuffer(buffer: Buffer, hex: string): { txHex: string; error?: string } {
  try {
    // @bsv/sdk v2 Transaction.fromBEEF(number[]) → Transaction
    const tx = (Transaction as any).fromBEEF?.(Array.from(buffer));
    if (tx) {
      return { txHex: tx.toHex() };
    }
  } catch {
    // fromBEEF not available or parse failed
  }

  // Fallback: return raw hex for downstream verification
  return { txHex: hex };
}

// ── TXID computation ─────────────────────────────────────────

export function computeTxid(txHex: string): string {
  const bytes = Buffer.from(txHex, 'hex');
  const hash = Hash.hash256(Array.from(bytes));
  return Buffer.from(hash).reverse().toString('hex');
}
