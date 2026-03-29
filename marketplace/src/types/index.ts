import { z } from 'zod';

// ── Zod Schemas ──────────────────────────────────────────────

export const CreateListingSchema = z.object({
  promptText: z.string().min(1).max(10_000),
  model: z.string().min(1).max(100),
  tags: z.array(z.string().min(1).max(50)).min(1).max(10),
  priceSats: z.number().int().min(1),
  royaltyBps: z.number().int().min(0).max(10_000).default(500),
  sellerAddress: z.string().min(1),
});

export const CatalogSearchSchema = z.object({
  tag: z.string().optional(),
  model: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// ── x402 Client Payment Format (what the x402 skill actually emits) ──
// Priority format: derivationPrefix + derivationSuffix + transaction (base64 BEEF)

export const X402PaymentSchema = z.object({
  derivationPrefix: z.string().min(1),
  derivationSuffix: z.string().min(1).optional(),
  transaction: z.string().min(1), // base64-encoded BEEF transaction
});

// ── BRC-29 Canonical Payment Message ─────────────────────────
// Interop format for broader ecosystem

export const BRC29PaymentSchema = z.object({
  protocol: z.literal('brc-29').default('brc-29'),
  senderIdentityKey: z.string().min(1),
  derivationPrefix: z.string().min(1),
  transactions: z.array(z.object({
    rawTx: z.string().min(1),
    inputs: z.record(z.any()).optional(),
    mapiResponses: z.array(z.any()).optional(),
  })).min(1),
});

// Legacy header-based schema (backwards compatibility)
export const LegacyBRC29HeadersSchema = z.object({
  'x-brc29-tx': z.string().min(1),
  'x-brc31-auth': z.string().min(1).optional(),
  'x-nonce': z.string().min(1),
});

// ── BRC-105 version constant ─────────────────────────────────
// CRITICAL: must be '1.0' not '1'. The x402 client validates strictly:
//   if version != PAYMENT_VERSION the agent will not pay.
export const BRC105_VERSION = '1.0' as const;

// ── BRC-105 402 Response ─────────────────────────────────────

export interface BRC105PaymentRequired {
  error: 'payment_required';
  version: typeof BRC105_VERSION;
  satoshisRequired: number;
  serverIdentityKey: string;
  derivationPrefix: string;
  sellerAddress: string;
  platformAddress: string;
  listingId: string;
}

// ── Legacy 402 (backwards compat with v1 clients) ────────────

export interface PaymentRequired402 {
  error: 'payment_required';
  amountSats: number;
  payTo: string;
  nonce: string;
}

// ── TypeScript Interfaces ────────────────────────────────────

export interface Listing {
  id: string;
  promptText: string;
  model: string;
  tags: string[];
  priceSats: number;
  royaltyBps: number;
  sellerAddress: string;
  inscriptionTxid: string | null;
  status: 'active' | 'consumed' | 'delisted';
  createdAt: string;
  updatedAt: string;
}

export interface ListingRow {
  id: string;
  prompt_text: string;
  model: string;
  price_sats: number;
  royalty_bps: number;
  seller_address: string;
  inscription_txid: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CatalogEntry {
  id: string;
  model: string;
  tags: string[];
  priceSats: number;
  royaltyBps: number;
  sellerAddress: string;
  inscriptionTxid: string | null;
  createdAt: string;
}

export interface Purchase {
  id: string;
  listingId: string;
  buyerAddress: string | null;
  paymentTxid: string;
  amountSats: number;
  sellerShare: number;
  platformShare: number;
  createdAt: string;
}

export interface PurchaseRow {
  id: string;
  listing_id: string;
  buyer_address: string | null;
  payment_txid: string;
  amount_sats: number;
  seller_share: number;
  platform_share: number;
  created_at: string;
}

export interface NonceRow {
  nonce: string;
  listing_id: string;
  created_at: string;
  expires_at: string;
  consumed: number;
}

export interface PurchaseReceipt {
  txid: string;
  amountSats: number;
}

export interface AgentPromptResponse {
  promptText: string;
  receipt: PurchaseReceipt;
}

export interface PaymentVerifyResult {
  valid: boolean;
  error?: string;
  sellerShare: number;
  platformShare: number;
}

export interface BroadcastResult {
  txid: string;
  status: 'success' | 'error';
  error?: string;
}

// ── x402-info Discovery Manifest ─────────────────────────────

export interface X402InfoManifest {
  version: '1.0';
  name: string;
  description: string;
  serverIdentityKey: string;
  endpoints: X402Endpoint[];
  supportedProtocols: string[];
}

export interface X402Endpoint {
  path: string;
  method: string;
  description: string;
  priceSats: number | 'variable';
  model?: string;
}

export type CreateListingInput = z.infer<typeof CreateListingSchema>;
export type CatalogSearchParams = z.infer<typeof CatalogSearchSchema>;
export type BRC29Payment = z.infer<typeof BRC29PaymentSchema>;
export type X402Payment = z.infer<typeof X402PaymentSchema>;
