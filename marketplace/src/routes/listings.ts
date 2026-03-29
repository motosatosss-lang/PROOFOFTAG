import type { FastifyInstance } from 'fastify';
import type { Database } from '../db/connection.js';
import { CreateListingSchema } from '../types/index.js';
import { createListing } from '../models/listing.js';

export function listingRoutes(app: FastifyInstance, db: Database): void {
  app.post('/v1/listings', async (request, reply) => {
    const parsed = CreateListingSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'invalid_input',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const listing = createListing(db, parsed.data);

    return reply.status(201).send(listing);
  });
}
