import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/connection.js';
import { CatalogSearchSchema } from '../types/index.js';
import { searchListings } from '../models/listing.js';

export function catalogRoutes(app: FastifyInstance, db: Database): void {
  app.get('/v1/prompts', async (request, reply) => {
    const query = request.query as Record<string, string>;

    const parsed = CatalogSearchSchema.safeParse(query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'invalid_query',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { tag, model, limit, offset } = parsed.data;
    const result = searchListings(db, { tag, model, limit, offset });

    reply.header('X-Total-Count', result.total.toString());
    return reply.send({
      listings: result.listings,
      total: result.total,
      limit,
      offset,
    });
  });
}
