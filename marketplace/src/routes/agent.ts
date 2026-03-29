import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/connection.js';
import type { IBroadcaster } from '../services/broadcast-adapter.js';
import type { BRC105PaymentRequired, AgentPromptResponse, Listing } from '../types/index.js';
import { BRC105_VERSION, X402PaymentSchema, BRC29PaymentSchema } from '../types/index.js';
import { getListingById, markConsumed } from '../models/listing.js';
import { createNonce, validateNonce, consumeNonce } from '../models/nonce.js';
import { verifyPaymentTx, decodeBEEFToTxHex, computeSplit } from '../services/payment-verifier.js';
import { recordPurchase } from '../models/purchase.js';

export interface AgentRouteOpts {
  db: Database;
  broadcaster: IBroadcaster;
  platformAddress: string;
  identityKey: string;
  nonceTtlSeconds: number;
}

export function agentRoutes(app: FastifyInstance, opts: AgentRouteOpts): void {
  const { db, broadcaster, platformAddress, identityKey, nonceTtlSeconds } = opts;

  app.get<{ Params: { id: string } }>('/v1/agent/prompts/:id', async (request, reply) => {
    const { id } = request.params;

    // Look up listing
    const listing = getListingById(db, id);
    if (!listing) {
      return reply.status(404).send({ error: 'listing_not_found' });
    }
    if (listing.status === 'consumed') {
      return reply.status(410).send({ error: 'listing_consumed' });
    }
    if (listing.status === 'delisted') {
      return reply.status(410).send({ error: 'listing_delisted' });
    }

    // ── Detect payment attempt (3 formats, priority order) ───
    const bsvPaymentHeader = request.headers['x-bsv-payment'] as string | undefined;
    const legacyNonce = request.headers['x-nonce'] as string | undefined;
    const legacyTx = request.headers['x-brc29-tx'] as string | undefined;

    if (bsvPaymentHeader) {
      try {
        const paymentMsg = JSON.parse(bsvPaymentHeader);

        // Format 1 (PRIORITY): x402 client format
        //   { derivationPrefix, derivationSuffix?, transaction (base64 BEEF) }
        const x402Parsed = X402PaymentSchema.safeParse(paymentMsg);
        if (x402Parsed.success) {
          return handleX402Payment(reply, { listing, payment: x402Parsed.data });
        }

        // Format 2: BRC-29 canonical
        //   { protocol, senderIdentityKey, derivationPrefix, transactions[{rawTx}] }
        const brc29Parsed = BRC29PaymentSchema.safeParse(paymentMsg);
        if (brc29Parsed.success) {
          return handleBRC29Payment(reply, { listing, payment: brc29Parsed.data });
        }

        // Neither format matched
        return reply.status(400).send({
          error: 'invalid_payment_message',
          detail: 'x-bsv-payment must be x402 format {derivationPrefix, transaction} or BRC-29 format {protocol, senderIdentityKey, derivationPrefix, transactions}',
        });
      } catch {
        return reply.status(400).send({ error: 'malformed_x_bsv_payment_json' });
      }
    }

    // Format 3 (LEGACY): header-based payment
    if (legacyNonce && legacyTx) {
      return handleLegacyPayment(reply, {
        listing,
        nonce: legacyNonce,
        txHex: legacyTx,
        auth: (request.headers['x-brc31-auth'] as string) ?? '',
      });
    }

    // ── Phase 1: Return 402 Payment Required (BRC-105) ──────
    const nonceInfo = createNonce(db, id, nonceTtlSeconds);

    const body: BRC105PaymentRequired = {
      error: 'payment_required',
      version: BRC105_VERSION,
      satoshisRequired: listing.priceSats,
      serverIdentityKey: identityKey,
      derivationPrefix: nonceInfo.nonce,
      sellerAddress: listing.sellerAddress,
      platformAddress: platformAddress,
      listingId: listing.id,
    };

    reply.status(402);

    // BRC-105 spec headers — version MUST be '1.0' (x402 client validates strictly)
    reply.header('x-bsv-payment-version', BRC105_VERSION);
    reply.header('x-bsv-payment-satoshis-required', listing.priceSats.toString());
    reply.header('x-bsv-payment-derivation-prefix', nonceInfo.nonce);

    // BRC-118: announce supported transport modes
    reply.header('x-bsv-payment-transports', 'header');

    // Legacy headers (backwards compat)
    reply.header('X-Amount-Sats', listing.priceSats.toString());
    reply.header('X-Pay-To', listing.sellerAddress);
    reply.header('X-Nonce', nonceInfo.nonce);

    return reply.send(body);
  });

  // ── x402 client payment handler (base64 BEEF) ─────────────
  async function handleX402Payment(
    reply: any,
    args: { listing: Listing; payment: { derivationPrefix: string; derivationSuffix?: string; transaction: string } }
  ) {
    const { listing, payment } = args;
    const derivationPrefix = payment.derivationPrefix;

    // 1. Validate derivationPrefix
    const nonceResult = validateNonce(db, derivationPrefix);
    if (!nonceResult.valid) {
      return reply.status(400).send({
        error: 'invalid_derivation_prefix',
        detail: nonceResult.error,
      });
    }
    if (nonceResult.listingId !== listing.id) {
      return reply.status(400).send({ error: 'derivation_prefix_listing_mismatch' });
    }

    // 2. Decode base64 BEEF → raw TX hex
    const decoded = decodeBEEFToTxHex(payment.transaction);
    if (decoded.error) {
      return reply.status(400).send({
        error: 'beef_decode_failed',
        detail: decoded.error,
      });
    }

    // 3. Verify payment TX outputs
    const verifyResult = verifyPaymentTx({
      txHex: decoded.txHex,
      sellerAddress: listing.sellerAddress,
      platformAddress,
      priceSats: listing.priceSats,
      royaltyBps: listing.royaltyBps,
    });

    if (!verifyResult.valid) {
      return reply.status(400).send({
        error: 'payment_verification_failed',
        detail: verifyResult.error,
      });
    }

    // 4. Broadcast TX
    const broadcastResult = await broadcaster.broadcastTx(decoded.txHex);
    if (broadcastResult.status === 'error') {
      return reply.status(502).send({
        error: 'broadcast_failed',
        detail: broadcastResult.error,
      });
    }

    // 5. ATOMIC: consume nonce + record purchase + mark consumed
    const commitPurchase = db.transaction(() => {
      consumeNonce(db, derivationPrefix);
      recordPurchase(db, {
        listingId: listing.id,
        paymentTxid: broadcastResult.txid,
        amountSats: listing.priceSats,
        sellerShare: verifyResult.sellerShare,
        platformShare: verifyResult.platformShare,
      });
      markConsumed(db, listing.id);
    });
    commitPurchase();

    return reply.status(200).send({
      promptText: listing.promptText,
      receipt: { txid: broadcastResult.txid, amountSats: listing.priceSats },
    } satisfies AgentPromptResponse);
  }

  // ── BRC-29 canonical payment handler ───────────────────────
  async function handleBRC29Payment(
    reply: any,
    args: { listing: Listing; payment: { derivationPrefix: string; senderIdentityKey: string; transactions: Array<{ rawTx: string }> } }
  ) {
    const { listing, payment } = args;
    const derivationPrefix = payment.derivationPrefix;

    // 1. Validate derivationPrefix
    const nonceResult = validateNonce(db, derivationPrefix);
    if (!nonceResult.valid) {
      return reply.status(400).send({
        error: 'invalid_derivation_prefix',
        detail: nonceResult.error,
      });
    }
    if (nonceResult.listingId !== listing.id) {
      return reply.status(400).send({ error: 'derivation_prefix_listing_mismatch' });
    }

    if (!payment.transactions || payment.transactions.length === 0) {
      return reply.status(400).send({ error: 'missing_transactions' });
    }
    const txHex = payment.transactions[0].rawTx;

    // 2. Verify payment TX outputs
    const verifyResult = verifyPaymentTx({
      txHex,
      sellerAddress: listing.sellerAddress,
      platformAddress,
      priceSats: listing.priceSats,
      royaltyBps: listing.royaltyBps,
    });

    if (!verifyResult.valid) {
      return reply.status(400).send({
        error: 'payment_verification_failed',
        detail: verifyResult.error,
      });
    }

    // 3. Broadcast TX
    const broadcastResult = await broadcaster.broadcastTx(txHex);
    if (broadcastResult.status === 'error') {
      return reply.status(502).send({
        error: 'broadcast_failed',
        detail: broadcastResult.error,
      });
    }

    // 4. ATOMIC: consume nonce + record purchase + mark consumed
    const commitPurchase = db.transaction(() => {
      consumeNonce(db, derivationPrefix);
      recordPurchase(db, {
        listingId: listing.id,
        buyerAddress: payment.senderIdentityKey,
        paymentTxid: broadcastResult.txid,
        amountSats: listing.priceSats,
        sellerShare: verifyResult.sellerShare,
        platformShare: verifyResult.platformShare,
      });
      markConsumed(db, listing.id);
    });
    commitPurchase();

    return reply.status(200).send({
      promptText: listing.promptText,
      receipt: { txid: broadcastResult.txid, amountSats: listing.priceSats },
    } satisfies AgentPromptResponse);
  }

  // ── Legacy header-based payment handler ────────────────────
  async function handleLegacyPayment(
    reply: any,
    args: { listing: Listing; nonce: string; txHex: string; auth: string }
  ) {
    const { listing, nonce, txHex } = args;

    // 1. Validate nonce
    const nonceResult = validateNonce(db, nonce);
    if (!nonceResult.valid) {
      return reply.status(400).send({
        error: 'invalid_nonce',
        detail: nonceResult.error,
      });
    }
    if (nonceResult.listingId !== listing.id) {
      return reply.status(400).send({ error: 'nonce_listing_mismatch' });
    }

    // 2. Verify payment TX outputs
    const verifyResult = verifyPaymentTx({
      txHex,
      sellerAddress: listing.sellerAddress,
      platformAddress,
      priceSats: listing.priceSats,
      royaltyBps: listing.royaltyBps,
    });

    if (!verifyResult.valid) {
      return reply.status(400).send({
        error: 'payment_verification_failed',
        detail: verifyResult.error,
      });
    }

    // 3. Broadcast TX
    const broadcastResult = await broadcaster.broadcastTx(txHex);
    if (broadcastResult.status === 'error') {
      return reply.status(502).send({
        error: 'broadcast_failed',
        detail: broadcastResult.error,
      });
    }

    // 4. ATOMIC: consume nonce + record purchase + mark consumed
    const commitPurchase = db.transaction(() => {
      consumeNonce(db, nonce);
      recordPurchase(db, {
        listingId: listing.id,
        paymentTxid: broadcastResult.txid,
        amountSats: listing.priceSats,
        sellerShare: verifyResult.sellerShare,
        platformShare: verifyResult.platformShare,
      });
      markConsumed(db, listing.id);
    });
    commitPurchase();

    return reply.status(200).send({
      promptText: listing.promptText,
      receipt: { txid: broadcastResult.txid, amountSats: listing.priceSats },
    } satisfies AgentPromptResponse);
  }
}
