import { loadEnv } from './config/env.js';
import { initDb } from './db/connection.js';
import { createBroadcaster } from './services/broadcast-adapter.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const db = await initDb(env.SQLITE_PATH);
  const broadcaster = createBroadcaster(env.USE_REAL_BROADCASTER);

  const app = await buildApp({ env, db, broadcaster });

  try {
    const address = await app.listen({ port: env.PORT, host: '0.0.0.0' });
    console.log(`\n  Prompt Marketplace API listening on ${address}\n`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
