import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createMemoryDb, type Database } from '../../src/db/connection.js';
import { createListing } from '../../src/models/listing.js';
import { createNonce, validateNonce, consumeNonce, cleanExpiredNonces } from '../../src/models/nonce.js';

let db: Database;

beforeEach(async () => {
  db = await createMemoryDb();
});

afterEach(() => {
  db.close();
});

const sampleListing = {
  promptText: 'Test',
  model: 'claude-opus-4',
  tags: ['test'],
  priceSats: 500,
  royaltyBps: 500,
  sellerAddress: '1Seller',
};

describe('Nonce model', () => {
  it('creates a 64-char hex nonce', () => {
    const listing = createListing(db, sampleListing);
    const nonce = createNonce(db, listing.id, 600);

    expect(nonce.nonce).toMatch(/^[0-9a-f]{64}$/);
    expect(nonce.listingId).toBe(listing.id);
  });

  it('validates a fresh nonce', () => {
    const listing = createListing(db, sampleListing);
    const nonce = createNonce(db, listing.id, 600);

    const result = validateNonce(db, nonce.nonce);
    expect(result.valid).toBe(true);
    expect(result.listingId).toBe(listing.id);
  });

  it('rejects unknown nonce', () => {
    const result = validateNonce(db, 'deadbeef'.repeat(8));
    expect(result.valid).toBe(false);
    expect(result.error).toBe('nonce_not_found');
  });

  it('rejects consumed nonce', () => {
    const listing = createListing(db, sampleListing);
    const nonce = createNonce(db, listing.id, 600);
    consumeNonce(db, nonce.nonce);

    const result = validateNonce(db, nonce.nonce);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('nonce_already_used');
  });

  it('rejects expired nonce', () => {
    const listing = createListing(db, sampleListing);
    // TTL = 0 seconds -> already expired
    const nonce = createNonce(db, listing.id, 0);

    const result = validateNonce(db, nonce.nonce);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('nonce_expired');
  });

  it('cleans expired nonces', () => {
    const listing = createListing(db, sampleListing);
    createNonce(db, listing.id, 0); // already expired
    createNonce(db, listing.id, 0); // already expired
    createNonce(db, listing.id, 600); // still valid

    const cleaned = cleanExpiredNonces(db);
    expect(cleaned).toBe(2);

    // Valid nonce should still exist
    const rows = db.prepare('SELECT COUNT(*) as cnt FROM nonces').get() as { cnt: number };
    expect(rows.cnt).toBe(1);
  });
});
