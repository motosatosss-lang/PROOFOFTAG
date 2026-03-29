import type { Database } from '../db/connection.js';
import { randomBytes } from 'crypto';

export interface NonceInfo {
  nonce: string;
  listingId: string;
  expiresAt: string;
}

export function createNonce(db: Database, listingId: string, ttlSeconds: number = 600): NonceInfo {
  const nonce = randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000).toISOString();

  db.prepare(`
    INSERT INTO nonces (nonce, listing_id, created_at, expires_at, consumed)
    VALUES (?, ?, ?, ?, 0)
  `).run(nonce, listingId, now.toISOString(), expiresAt);

  return { nonce, listingId, expiresAt };
}

export function validateNonce(
  db: Database,
  nonce: string
): { valid: boolean; listingId?: string; error?: string } {
  const row = db.prepare('SELECT * FROM nonces WHERE nonce = ?').get(nonce) as
    | { nonce: string; listing_id: string; expires_at: string; consumed: number }
    | undefined;

  if (!row) {
    return { valid: false, error: 'nonce_not_found' };
  }

  if (row.consumed === 1) {
    return { valid: false, error: 'nonce_already_used' };
  }

  // Use <= so TTL=0 is treated as expired
  if (new Date(row.expires_at) <= new Date()) {
    return { valid: false, error: 'nonce_expired' };
  }

  return { valid: true, listingId: row.listing_id };
}

export function consumeNonce(db: Database, nonce: string): void {
  db.prepare('UPDATE nonces SET consumed = 1 WHERE nonce = ?').run(nonce);
}

export function cleanExpiredNonces(db: Database): number {
  // Compare against current ISO timestamp for consistency
  const now = new Date().toISOString();
  const result = db.prepare('DELETE FROM nonces WHERE expires_at <= ?').run(now);
  return result.changes;
}
