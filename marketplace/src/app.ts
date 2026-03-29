import Fastify, { type FastifyInstance } from 'fastify';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Database } from './db/connection.js';
import type { EnvConfig } from './config/env.js';
import type { X402InfoManifest } from './types/index.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { registerRateLimit } from './plugins/rate-limit.js';
import { catalogRoutes } from './routes/catalog.js';
import { listingRoutes } from './routes/listings.js';
import { agentRoutes } from './routes/agent.js';
import type { IBroadcaster } from './services/broadcast-adapter.js';
import { cleanExpiredNonces } from './models/nonce.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface AppDeps {
  env: EnvConfig;
  db: Database;
  broadcaster: IBroadcaster;
  /** Set false in tests to skip @fastify/static (default: true) */
  serveStatic?: boolean;
}

/**
 * Build the Fastify app — testable factory function.
 */
export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const { serveStatic = true } = deps;

  const app = Fastify({
    logger: {
      level: 'info',
    },
  });

  // ── Static frontend (/public) ─────────────────────────────────────────────
  // Dynamic import so tests can opt-out without installing @fastify/static.
  if (serveStatic) {
    const { default: fastifyStatic } = await import('@fastify/static');
    await app.register(fastifyStatic, {
      root: join(__dirname, '..', 'public'),
      prefix: '/',
      decorateReply: false,
    });
  }

  // Plugins
  registerErrorHandler(app);
  await registerRateLimit(app, deps.env.RATE_LIMIT_MAX);

  // Routes
  catalogRoutes(app, deps.db);
  listingRoutes(app, deps.db);
  agentRoutes(app, {
    db: deps.db,
    broadcaster: deps.broadcaster,
    platformAddress: deps.env.PLATFORM_ADDRESS,
    identityKey: deps.env.IDENTITY_KEY,
    nonceTtlSeconds: deps.env.NONCE_TTL_SECONDS,
  });

  // Health check
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  // ── .well-known/x402-info — Agent Discovery Manifest ───────
  // Exposes server identity + endpoint pricing for x402 skill discovery.
  // Aligned with x402agency.com/.well-known/agents convention.
  app.get('/.well-known/x402-info', async () => {
    const manifest: X402InfoManifest = {
      version: '1.0',
      name: 'Prompt Marketplace',
      description: 'BSV-native marketplace for AI prompts. Pay-per-prompt via BRC-29/105 402 flow.',
      serverIdentityKey: deps.env.IDENTITY_KEY,
      endpoints: [
        {
          path: '/v1/agent/prompts/:id',
          method: 'GET',
          description: 'Purchase and retrieve a prompt by listing ID. Returns 402 with BRC-105 payment requirements.',
          priceSats: 'variable',
        },
        {
          path: '/v1/prompts',
          method: 'GET',
          description: 'Browse prompt catalog. Free. Filter by ?tag= and ?model=.',
          priceSats: 0,
        },
      ],
      supportedProtocols: ['brc-29', 'brc-31', 'brc-105'],
    };
    return manifest;
  });

  // Periodic nonce cleanup (every 5 minutes)
  let cleanupInterval: ReturnType<typeof setInterval>;
  app.addHook('onReady', async () => {
    cleanupInterval = setInterval(() => {
      try {
        const cleaned = cleanExpiredNonces(deps.db);
        if (cleaned > 0) {
          app.log.info(`Cleaned ${cleaned} expired nonces`);
        }
      } catch (e) {
        app.log.error(e, 'Nonce cleanup failed');
      }
    }, 5 * 60 * 1000);
  });

  app.addHook('onClose', async () => {
    if (cleanupInterval) clearInterval(cleanupInterval);
  });

  return app;
}
