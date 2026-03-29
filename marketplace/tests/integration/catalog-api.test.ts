import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestContext, destroyTestContext, type TestContext } from '../helpers.js';
import { createListing } from '../../src/models/listing.js';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestContext();
});

afterAll(async () => {
  await destroyTestContext(ctx);
});

describe('GET /v1/prompts', () => {
  it('returns empty catalog', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.listings).toEqual([]);
    expect(body.total).toBe(0);
  });

  it('returns listings without promptText', async () => {
    createListing(ctx.db, {
      promptText: 'Secret prompt content',
      model: 'claude-opus-4',
      tags: ['test'],
      priceSats: 250,
      royaltyBps: 500,
      sellerAddress: '1Seller',
    });

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBeGreaterThanOrEqual(1);

    const entry = body.listings.find((l: any) => l.model === 'claude-opus-4');
    expect(entry).toBeDefined();
    expect(entry).not.toHaveProperty('promptText');
    expect(entry.priceSats).toBe(250);
  });

  it('filters by tag', async () => {
    createListing(ctx.db, {
      promptText: 'A',
      model: 'claude-sonnet-4',
      tags: ['unique-tag-alpha'],
      priceSats: 100,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts?tag=unique-tag-alpha',
    });
    const body = res.json();
    expect(body.total).toBe(1);
    expect(body.listings[0].tags).toContain('unique-tag-alpha');
  });

  it('filters by model', async () => {
    createListing(ctx.db, {
      promptText: 'B',
      model: 'claude-haiku-3',
      tags: ['haiku-test'],
      priceSats: 50,
      royaltyBps: 500,
      sellerAddress: '1S',
    });

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts?model=claude-haiku-3',
    });
    const body = res.json();
    expect(body.total).toBe(1);
    expect(body.listings[0].model).toBe('claude-haiku-3');
  });

  it('paginates with limit and offset', async () => {
    // Create enough listings for pagination
    for (let i = 0; i < 5; i++) {
      createListing(ctx.db, {
        promptText: `Paginated ${i}`,
        model: 'paginate-model',
        tags: [`paginate-${i}`],
        priceSats: 100,
        royaltyBps: 500,
        sellerAddress: '1S',
      });
    }

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts?model=paginate-model&limit=2&offset=0',
    });
    const body = res.json();
    expect(body.listings).toHaveLength(2);
    expect(body.total).toBe(5);
  });

  it('sets X-Total-Count header', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/v1/prompts',
    });
    expect(res.headers['x-total-count']).toBeDefined();
  });
});
