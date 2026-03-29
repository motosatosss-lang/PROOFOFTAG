import type { Database } from '../db/connection.js';
import { v4 as uuid } from 'uuid';
import type { Purchase, PurchaseRow } from '../types/index.js';

function rowToPurchase(row: PurchaseRow): Purchase {
  return {
    id: row.id,
    listingId: row.listing_id,
    buyerAddress: row.buyer_address,
    paymentTxid: row.payment_txid,
    amountSats: row.amount_sats,
    sellerShare: row.seller_share,
    platformShare: row.platform_share,
    createdAt: row.created_at,
  };
}

export interface RecordPurchaseInput {
  listingId: string;
  buyerAddress?: string;
  paymentTxid: string;
  amountSats: number;
  sellerShare: number;
  platformShare: number;
}

export function recordPurchase(db: Database.Database, input: RecordPurchaseInput): Purchase {
  const id = uuid();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO purchases (id, listing_id, buyer_address, payment_txid, amount_sats, seller_share, platform_share, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.listingId, input.buyerAddress ?? null, input.paymentTxid, input.amountSats, input.sellerShare, input.platformShare, now);

  return {
    id,
    listingId: input.listingId,
    buyerAddress: input.buyerAddress ?? null,
    paymentTxid: input.paymentTxid,
    amountSats: input.amountSats,
    sellerShare: input.sellerShare,
    platformShare: input.platformShare,
    createdAt: now,
  };
}

export function getPurchaseByTxid(db: Database.Database, txid: string): Purchase | null {
  const row = db.prepare('SELECT * FROM purchases WHERE payment_txid = ?').get(txid) as PurchaseRow | undefined;
  return row ? rowToPurchase(row) : null;
}

export function getPurchasesByListing(db: Database.Database, listingId: string): Purchase[] {
  const rows = db.prepare('SELECT * FROM purchases WHERE listing_id = ? ORDER BY created_at DESC').all(listingId) as PurchaseRow[];
  return rows.map(rowToPurchase);
}
