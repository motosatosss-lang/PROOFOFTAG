import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createMemoryDb, type Database } from '../../src/db/connection.js';
import { createListing, getListingById, searchListings, markConsumed, delistListing } from '../../src/models/listing.js';

let db: Database;

beforeEach(async () => {
  db = await createMemoryDb();
});

afterEach(() => {
  db.close();
});

describe('Listing model', () => {
  const sampleInput = {
    promptText: 'Test prompt text',
    model: 'claude-opus-4',
    tags: ['test', 'unit'],
    priceSats: 500,
    royaltyBps: 500,
    sellerAddress: '1SellerAddress',
  };

  it('creates a listing with UUID and correct fields', () => {
    const listing = createListing(db, sampleInput);

    expect(listing.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(listing.promptText).toBe('Test prompt text');
    expect(listing.model).toBe('claude-opus-4');
    expect(listing.tags).toEqual(['test', 'unit']);
    expect(listing.priceSats).toBe(500);
    expect(listing.royaltyBps).toBe(500);
    expect(listing.sellerAddress).toBe('1SellerAddress');
    expect(listing.status).toBe('active');
    expect(listing.inscriptionTxid).toBeNull();
  });

  it('retrieves listing by ID', () => {
    const created = createListing(db, sampleInput);
    const found = getListingById(db, created.id);

    expect(found).not.toBeNull();
    expect(found!.id).toBe(created.id);
    expect(found!.promptText).toBe('Test prompt text');
    expect(found!.tags).toEqual(['test', 'unit']);
  });

  it('returns null for missing listing', () => {
    expect(getListingById(db, 'nonexistent')).toBeNull();
  });

  it('searches by tag', () => {
    createListing(db, { ...sampleInput, tags: ['alpha'] });
    createListing(db, { ...sampleInput, tags: ['beta'] });
    createListing(db, { ...sampleInput, tags: ['alpha', 'gamma'] });

    const result = searchListings(db, { tag: 'alpha', limit: 100, offset: 0 });
    expect(result.total).toBe(2);
    expect(result.listings).toHaveLength(2);
  });

  it('searches by model', () => {
    createListing(db, { ...sampleInput, model: 'claude-opus-4' });
    createListing(db, { ...sampleInput, model: 'claude-sonnet-4' });

    const result = searchListings(db, { model: 'claude-opus-4', limit: 100, offset: 0 });
    expect(result.total).toBe(1);
    expect(result.listings[0].model).toBe('claude-opus-4');
  });

  it('excludes promptText from search results', () => {
    createListing(db, sampleInput);
    const result = searchListings(db, { limit: 100, offset: 0 });
    const entry = result.listings[0];
    expect(entry).not.toHaveProperty('promptText');
  });

  it('paginates results', () => {
    for (let i = 0; i < 5; i++) {
      createListing(db, { ...sampleInput, tags: [`tag-${i}`] });
    }

    const page1 = searchListings(db, { limit: 2, offset: 0 });
    expect(page1.listings).toHaveLength(2);
    expect(page1.total).toBe(5);

    const page2 = searchListings(db, { limit: 2, offset: 2 });
    expect(page2.listings).toHaveLength(2);
  });

  it('marks listing as consumed', () => {
    const listing = createListing(db, sampleInput);
    markConsumed(db, listing.id);

    const found = getListingById(db, listing.id);
    expect(found!.status).toBe('consumed');
  });

  it('marks listing as delisted', () => {
    const listing = createListing(db, sampleInput);
    delistListing(db, listing.id);

    const found = getListingById(db, listing.id);
    expect(found!.status).toBe('delisted');
  });

  it('consumed listings excluded from search', () => {
    const listing = createListing(db, sampleInput);
    markConsumed(db, listing.id);

    const result = searchListings(db, { limit: 100, offset: 0 });
    expect(result.total).toBe(0);
  });

  it('normalizes tags to lowercase', () => {
    const listing = createListing(db, { ...sampleInput, tags: ['CODE', 'Review'] });
    expect(listing.tags).toEqual(['code', 'review']);
  });
});
