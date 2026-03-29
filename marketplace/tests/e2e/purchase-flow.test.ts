import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestContext, destroyTestContext, type TestContext } from '../helpers.js';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestContext();
});

afterAll(async () => {
  await destroyTestContext(ctx);
});

describe('E2E: Create → Search → BRC-105 402 (version 1.0) → Payment lifecycle', () => {
  let listingId: string;

  it('Step 1: POST /v1/listings creates listing (201)', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'E2E test prompt for purchase flow',
        model: 'claude-opus-4',
        tags: ['e2e', 'purchase'],
        priceSats: 500,
        royaltyBps: 500,
        sellerAddress: '1E2ESellerAddress',
      },
    });

    expect(res.statusCode).toBe(201);
    listingId = res.json().id;
    expect(res.json().status).toBe('active');
  });

  it('Step 2: GET /v1/prompts catalog shows listing (no promptText)', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts?tag=e2e',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(1);
    expect(body.listings[0].id).toBe(listingId);
    expect(body.listings[0]).not.toHaveProperty('promptText');
  });

  it('Step 3: GET /v1/agent/prompts/:id returns BRC-105 402 (version=1.0)', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listingId}`,
    });

    expect(res.statusCode).toBe(402);

    // BRC-105 body — version MUST be '1.0'
    const body = res.json();
    expect(body.version).toBe('1.0');
    expect(body.satoshisRequired).toBe(500);
    expect(body.serverIdentityKey).toBe(ctx.env.IDENTITY_KEY);
    expect(body.derivationPrefix).toMatch(/^[0-9a-f]{64}$/);

    // BRC-105 headers
    expect(res.headers['x-bsv-payment-version']).toBe('1.0');
    expect(res.headers['x-bsv-payment-satoshis-required']).toBe('500');
    expect(res.headers['x-bsv-payment-derivation-prefix']).toBeDefined();
  });

  it('Step 4: x402 format payment (invalid TX → 400)', async () => {
    const res402 = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listingId}`,
    });
    const { derivationPrefix } = res402.json();

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listingId}`,
      headers: {
        'x-bsv-payment': JSON.stringify({
          derivationPrefix,
          derivationSuffix: 'test',
          transaction: Buffer.from('0100000001', 'hex').toString('base64'),
        }),
      },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('payment_verification_failed');
  });

  it('Step 5: Listing still active (payment failed → not consumed)', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/v1/agent/prompts/${listingId}`,
    });
    expect(res.statusCode).toBe(402);
  });
});

describe('E2E: .well-known/x402-info manifest', () => {
  it('returns manifest with identity key + supported protocols', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/.well-known/x402-info',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();

    expect(body.version).toBe('1.0');
    expect(body.name).toBe('Prompt Marketplace');
    expect(body.serverIdentityKey).toBe(ctx.env.IDENTITY_KEY);
    expect(body.supportedProtocols).toEqual(['brc-29', 'brc-31', 'brc-105']);
    expect(body.endpoints).toHaveLength(2);

    const agentEndpoint = body.endpoints.find((e: any) => e.path.includes('agent'));
    expect(agentEndpoint.priceSats).toBe('variable');
  });
});

describe('E2E: Health check', () => {
  it('GET /health returns ok', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe('ok');
  });
});
