import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestContext, destroyTestContext, type TestContext } from '../helpers.js';
import { createListing, markConsumed } from '../../src/models/listing.js';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestContext();
});

afterAll(async () => {
  await destroyTestContext(ctx);
});

describe('GET /v1/agent/prompts/:id — BRC-105 402 flow', () => {
  it('returns 404 for unknown listing', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/agent/prompts/nonexistent-id',
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error).toBe('listing_not_found');
  });

  it('returns 402 with BRC-105 headers (version 1.0)', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'Secret prompt',
      model: 'claude-opus-4',
      tags: ['test'],
      priceSats: 250,
      royaltyBps: 500,
      sellerAddress: '1SellerAddr',
    });

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
    });

    expect(res.statusCode).toBe(402);

    // BRC-105 spec headers — CRITICAL: version must be '1.0' for x402 client compat
    expect(res.headers['x-bsv-payment-version']).toBe('1.0');
    expect(res.headers['x-bsv-payment-satoshis-required']).toBe('250');
    expect(res.headers['x-bsv-payment-derivation-prefix']).toMatch(/^[0-9a-f]{64}$/);

    // BRC-118: transport negotiation
    expect(res.headers['x-bsv-payment-transports']).toBe('header');

    // Legacy headers
    expect(res.headers['x-amount-sats']).toBe('250');
    expect(res.headers['x-pay-to']).toBe('1SellerAddr');
    expect(res.headers['x-nonce']).toMatch(/^[0-9a-f]{64}$/);

    // BRC-105 body
    const body = res.json();
    expect(body.error).toBe('payment_required');
    expect(body.version).toBe('1.0');
    expect(body.satoshisRequired).toBe(250);
    expect(body.serverIdentityKey).toBe(ctx.env.IDENTITY_KEY);
    expect(body.derivationPrefix).toMatch(/^[0-9a-f]{64}$/);
    expect(body.sellerAddress).toBe('1SellerAddr');
    expect(body.platformAddress).toBe(ctx.env.PLATFORM_ADDRESS);
    expect(body.listingId).toBe(listing.id);
  });

  it('returns 410 for consumed listing', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'Consumed prompt',
      model: 'claude-opus-4',
      tags: ['test'],
      priceSats: 100,
      royaltyBps: 500,
      sellerAddress: '1S',
    });
    markConsumed(ctx.db, listing.id);

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
    });
    expect(res.statusCode).toBe(410);
    expect(res.json().error).toBe('listing_consumed');
  });

  it('returns 400 for invalid nonce on legacy payment', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'Bad nonce test',
      model: 'claude-opus-4',
      tags: ['test'],
      priceSats: 100,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
      headers: {
        'x-nonce': 'deadbeef'.repeat(8),
        'x-brc29-tx': 'aabbccdd',
      },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('invalid_nonce');
  });
});

describe('x402 client payment format (base64 BEEF)', () => {
  it('accepts x402 format: derivationPrefix + transaction', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'x402 format test prompt',
      model: 'claude-opus-4',
      tags: ['x402'],
      priceSats: 300,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    // Get derivationPrefix
    const res402 = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
    });
    expect(res402.statusCode).toBe(402);
    const { derivationPrefix } = res402.json();

    // Send x402 format payment (base64 "transaction" — will fail verification but format is accepted)
    const x402Payment = {
      derivationPrefix,
      derivationSuffix: 'abc123',
      transaction: Buffer.from('0100000001', 'hex').toString('base64'),
    };

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
      headers: {
        'x-bsv-payment': JSON.stringify(x402Payment),
      },
    });

    // TX verification fails (expected — no real signed TX), but format was accepted
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('payment_verification_failed');
  });

  it('rejects invalid derivationPrefix in x402 format', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'x402 bad prefix test',
      model: 'claude-opus-4',
      tags: ['x402'],
      priceSats: 200,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    const x402Payment = {
      derivationPrefix: 'deadbeef'.repeat(8), // not issued by server
      transaction: Buffer.from('01', 'hex').toString('base64'),
    };

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
      headers: {
        'x-bsv-payment': JSON.stringify(x402Payment),
      },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('invalid_derivation_prefix');
  });
});

describe('BRC-29 canonical payment format', () => {
  it('accepts BRC-29 format with senderIdentityKey + transactions', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'BRC-29 canonical test',
      model: 'claude-opus-4',
      tags: ['brc29'],
      priceSats: 500,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    const res402 = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
    });
    const { derivationPrefix } = res402.json();

    const brc29Payment = {
      protocol: 'brc-29',
      senderIdentityKey: '02' + 'ff'.repeat(32),
      derivationPrefix,
      transactions: [{ rawTx: '0100000001' }],
    };

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
      headers: {
        'x-bsv-payment': JSON.stringify(brc29Payment),
      },
    });

    // TX verification fails (expected), but BRC-29 format was parsed
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('payment_verification_failed');
  });
});

describe('Anti-replay', () => {
  it('rejects replay of consumed derivationPrefix', async () => {
    const listing = createListing(ctx.db, {
      promptText: 'Replay test',
      model: 'claude-opus-4',
      tags: ['replay'],
      priceSats: 100,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    // Get derivationPrefix
    const res402 = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
    });
    const { derivationPrefix } = res402.json();

    // Manually consume the nonce
    ctx.db.prepare('UPDATE nonces SET consumed = 1 WHERE nonce = ?').run(derivationPrefix);

    // Try x402 format with consumed prefix
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listing.id}`,
      headers: {
        'x-bsv-payment': JSON.stringify({
          derivationPrefix,
          transaction: Buffer.from('01', 'hex').toString('base64'),
        }),
      },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('invalid_derivation_prefix');
    expect(res.json().detail).toBe('nonce_already_used');
  });
});
