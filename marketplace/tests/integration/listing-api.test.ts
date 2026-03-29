import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestContext, destroyTestContext, type TestContext } from '../helpers.js';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestContext();
});

afterAll(async () => {
  await destroyTestContext(ctx);
});

describe('POST /v1/listings', () => {
  it('creates a listing and returns 201', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'You are an expert reviewer...',
        model: 'claude-opus-4',
        tags: ['review', 'code'],
        priceSats: 500,
        royaltyBps: 500,
        sellerAddress: '1SellerAddress',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.id).toBeDefined();
    expect(body.promptText).toBe('You are an expert reviewer...');
    expect(body.model).toBe('claude-opus-4');
    expect(body.tags).toEqual(['review', 'code']);
    expect(body.priceSats).toBe(500);
    expect(body.royaltyBps).toBe(500);
    expect(body.status).toBe('active');
  });

  it('returns 400 for missing required fields', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        model: 'claude-opus-4',
        // missing promptText, tags, sellerAddress
      },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.error).toBe('invalid_input');
  });

  it('returns 400 for priceSats = 0', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'Free prompt',
        model: 'claude-opus-4',
        tags: ['free'],
        priceSats: 0,
        sellerAddress: '1S',
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 for too many tags', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'Test',
        model: 'claude-opus-4',
        tags: Array.from({ length: 11 }, (_, i) => `tag-${i}`),
        priceSats: 100,
        sellerAddress: '1S',
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 for empty tags array', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'Test',
        model: 'claude-opus-4',
        tags: [],
        priceSats: 100,
        sellerAddress: '1S',
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('applies default royaltyBps of 500', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/v1/listings',
      payload: {
        promptText: 'Default royalty',
        model: 'claude-opus-4',
        tags: ['default'],
        priceSats: 100,
        sellerAddress: '1S',
      },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().royaltyBps).toBe(500);
  });
});
