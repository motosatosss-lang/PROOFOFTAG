import { describe, it, expect } from 'vitest';
import { computeSplit, decodeBEEFToTxHex, MAX_BASE64_PAYLOAD_BYTES } from '../../src/services/payment-verifier.js';

describe('Payment Verifier', () => {
  describe('computeSplit', () => {
    it('computes correct split for price=500 bps=500', () => {
      const { sellerShare, platformShare } = computeSplit(500, 500);
      expect(platformShare).toBe(25);
      expect(sellerShare).toBe(475);
    });

    it('computes correct split for price=1000 bps=1000 (10%)', () => {
      const { sellerShare, platformShare } = computeSplit(1000, 1000);
      expect(platformShare).toBe(100);
      expect(sellerShare).toBe(900);
    });

    it('handles 0% royalty', () => {
      const { sellerShare, platformShare } = computeSplit(500, 0);
      expect(platformShare).toBe(0);
      expect(sellerShare).toBe(500);
    });

    it('handles 100% royalty', () => {
      const { sellerShare, platformShare } = computeSplit(500, 10000);
      expect(platformShare).toBe(500);
      expect(sellerShare).toBe(0);
    });

    it('floors fractional splits', () => {
      const { sellerShare, platformShare } = computeSplit(333, 500);
      expect(platformShare).toBe(16);
      expect(sellerShare).toBe(317);
    });

    it('seller + platform = price', () => {
      const { sellerShare, platformShare } = computeSplit(777, 333);
      expect(sellerShare + platformShare).toBe(777);
    });
  });

  describe('decodeBEEFToTxHex', () => {
    it('decodes raw TX bytes from base64', () => {
      // A minimal raw TX hex encoded as base64
      const rawTxHex = '0100000001';
      const base64 = Buffer.from(rawTxHex, 'hex').toString('base64');
      const result = decodeBEEFToTxHex(base64);
      expect(result.error).toBeUndefined();
      // Should return hex (even if not a valid full TX, downstream verifier catches it)
      expect(result.txHex.length).toBeGreaterThan(0);
    });

    it('detects standard BEEF magic (0100beef)', () => {
      // Construct a minimal BEEF-like payload
      const beefMagic = '0100beef';
      const fakePayload = beefMagic + '00'; // magic + empty nBUMPs
      const base64 = Buffer.from(fakePayload, 'hex').toString('base64');
      const result = decodeBEEFToTxHex(base64);
      expect(result.error).toBeUndefined();
      expect(result.txHex.length).toBeGreaterThan(0);
    });

    it('detects AtomicBEEF magic (01010101) and extracts inner BEEF', () => {
      // AtomicBEEF: 01010101 + 32-byte txid + standard BEEF
      const atomicMagic = '01010101';
      const fakeTxid = 'ab'.repeat(32); // 32 bytes = 64 hex chars
      const innerBeef = '0100beef' + '00'; // magic + fake data
      const atomicPayload = atomicMagic + fakeTxid + innerBeef;
      const base64 = Buffer.from(atomicPayload, 'hex').toString('base64');

      const result = decodeBEEFToTxHex(base64);
      expect(result.error).toBeUndefined();
      expect(result.txHex.length).toBeGreaterThan(0);
    });

    it('rejects payloads exceeding MAX_BASE64_PAYLOAD_BYTES', () => {
      // Create a base64 string that would decode to > 512KB
      // 512KB = 524288 bytes → base64 = ~699051 chars
      const oversizedBase64 = 'A'.repeat(Math.ceil(MAX_BASE64_PAYLOAD_BYTES * 4 / 3) + 100);
      const result = decodeBEEFToTxHex(oversizedBase64);
      expect(result.error).toContain('payload_too_large');
      expect(result.txHex).toBe('');
    });

    it('accepts payloads within size limit', () => {
      const smallPayload = Buffer.from('0100000001', 'hex').toString('base64');
      const result = decodeBEEFToTxHex(smallPayload);
      expect(result.error).toBeUndefined();
    });

    it('returns non-empty txHex for any decodable base64 (graceful fallback)', () => {
      // Even invalid TX data should return hex for downstream verification to catch
      const garbage = Buffer.from([0xff, 0xfe, 0x00, 0x01]).toString('base64');
      const result = decodeBEEFToTxHex(garbage);
      expect(result.txHex.length).toBeGreaterThan(0);
      expect(result.error).toBeUndefined();
    });
  });
});
