import { createMemoryDb, type Database } from '../src/db/connection.js';
import { loadTestEnv, type EnvConfig } from '../src/config/env.js';
import { buildApp } from '../src/app.js';
import { MockBroadcaster } from '../src/services/broadcast-adapter.js';
import type { FastifyInstance } from 'fastify';

export interface TestContext {
  db: Database;
  app: FastifyInstance;
  env: EnvConfig;
  broadcaster: MockBroadcaster;
}

/**
 * Create an isolated test context with in-memory SQLite and mock broadcaster.
 */
export async function createTestContext(envOverrides?: Partial<EnvConfig>): Promise<TestContext> {
  const db = await createMemoryDb();
  const env = loadTestEnv(envOverrides);
  const broadcaster = new MockBroadcaster();

  const app = await buildApp({ env, db, broadcaster, serveStatic: false });

  return { db, app, env, broadcaster };
}

export async function destroyTestContext(ctx: TestContext): Promise<void> {
  await ctx.app.close();
  ctx.db.close();
}
