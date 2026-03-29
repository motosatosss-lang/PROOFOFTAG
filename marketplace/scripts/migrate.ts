import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { initDb, closeDb } from '../src/db/connection.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const dbPath = process.env.SQLITE_PATH ?? resolve(__dirname, '../data/marketplace.db');

console.log(`[MIGRATE] Database: ${dbPath}`);

await initDb(dbPath);

console.log('[MIGRATE] Done.');
closeDb();
