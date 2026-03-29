import type { Database } from '../db/connection.js';
import { v4 as uuid } from 'uuid';
import type { Listing, ListingRow, CatalogEntry, CreateListingInput } from '../types/index.js';

function rowToListing(row: ListingRow, tags: string[]): Listing {
  return {
    id: row.id,
    promptText: row.prompt_text,
    model: row.model,
    tags,
    priceSats: row.price_sats,
    royaltyBps: row.royalty_bps,
    sellerAddress: row.seller_address,
    inscriptionTxid: row.inscription_txid,
    status: row.status as Listing['status'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToCatalogEntry(row: ListingRow, tags: string[]): CatalogEntry {
  return {
    id: row.id,
    model: row.model,
    tags,
    priceSats: row.price_sats,
    royaltyBps: row.royalty_bps,
    sellerAddress: row.seller_address,
    inscriptionTxid: row.inscription_txid,
    createdAt: row.created_at,
  };
}

function getTagsForListing(db: Database.Database, listingId: string): string[] {
  const rows = db.prepare('SELECT tag FROM tags WHERE listing_id = ?').all(listingId) as { tag: string }[];
  return rows.map(r => r.tag);
}

export function createListing(db: Database.Database, input: CreateListingInput): Listing {
  const id = uuid();
  const now = new Date().toISOString();

  const insertListing = db.prepare(`
    INSERT INTO listings (id, prompt_text, model, price_sats, royalty_bps, seller_address, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `);

  const insertTag = db.prepare('INSERT INTO tags (listing_id, tag) VALUES (?, ?)');

  const tx = db.transaction(() => {
    insertListing.run(id, input.promptText, input.model, input.priceSats, input.royaltyBps, input.sellerAddress, now, now);
    for (const tag of input.tags) {
      insertTag.run(id, tag.toLowerCase());
    }
  });

  tx();

  return {
    id,
    promptText: input.promptText,
    model: input.model,
    tags: input.tags.map(t => t.toLowerCase()),
    priceSats: input.priceSats,
    royaltyBps: input.royaltyBps,
    sellerAddress: input.sellerAddress,
    inscriptionTxid: null,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
}

export function getListingById(db: Database.Database, id: string): Listing | null {
  const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as ListingRow | undefined;
  if (!row) return null;
  const tags = getTagsForListing(db, id);
  return rowToListing(row, tags);
}

export interface SearchResult {
  listings: CatalogEntry[];
  total: number;
}

export function searchListings(
  db: Database.Database,
  params: { tag?: string; model?: string; limit: number; offset: number }
): SearchResult {
  const conditions: string[] = ["l.status = 'active'"];
  const binds: any[] = [];
  let joinTags = false;

  if (params.tag) {
    joinTags = true;
    conditions.push('t.tag = ?');
    binds.push(params.tag.toLowerCase());
  }

  if (params.model) {
    conditions.push('l.model = ?');
    binds.push(params.model);
  }

  const where = conditions.join(' AND ');
  const join = joinTags ? 'JOIN tags t ON t.listing_id = l.id' : '';

  const countSql = `SELECT COUNT(DISTINCT l.id) as cnt FROM listings l ${join} WHERE ${where}`;
  const countRow = db.prepare(countSql).get(...binds) as { cnt: number };

  const dataSql = `
    SELECT DISTINCT l.* FROM listings l ${join}
    WHERE ${where}
    ORDER BY l.created_at DESC
    LIMIT ? OFFSET ?
  `;
  const rows = db.prepare(dataSql).all(...binds, params.limit, params.offset) as ListingRow[];

  const listings = rows.map(row => {
    const tags = getTagsForListing(db, row.id);
    return rowToCatalogEntry(row, tags);
  });

  return { listings, total: countRow.cnt };
}

export function markConsumed(db: Database.Database, id: string): void {
  db.prepare("UPDATE listings SET status = 'consumed', updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    id
  );
}

export function delistListing(db: Database.Database, id: string): void {
  db.prepare("UPDATE listings SET status = 'delisted', updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    id
  );
}

export function setInscriptionTxid(db: Database.Database, id: string, txid: string): void {
  db.prepare('UPDATE listings SET inscription_txid = ?, updated_at = ? WHERE id = ?').run(
    txid,
    new Date().toISOString(),
    id
  );
}
