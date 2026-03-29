import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { initDb, closeDb } from '../src/db/connection.js';
import { createListing } from '../src/models/listing.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const dbPath = process.env.SQLITE_PATH ?? resolve(__dirname, '../data/marketplace.db');

const db = await initDb(dbPath);

const seeds = [
  {
    promptText: 'You are an expert code reviewer. Analyze the following code for security vulnerabilities, performance issues, and best practice violations. Provide specific line-by-line feedback with severity ratings (critical/high/medium/low) and suggested fixes.',
    model: 'claude-opus-4',
    tags: ['code-review', 'security', 'best-practices'],
    priceSats: 500,
    royaltyBps: 500,
    sellerAddress: '1SellerExampleAddress111111111111',
  },
  {
    promptText: 'You are a data analyst. Given a CSV dataset, perform exploratory data analysis: identify distributions, correlations, outliers, and missing values. Generate a structured report with visualizations described in markdown tables.',
    model: 'claude-sonnet-4',
    tags: ['data-analysis', 'eda', 'csv'],
    priceSats: 250,
    royaltyBps: 300,
    sellerAddress: '1SellerExampleAddress222222222222',
  },
  {
    promptText: 'You are a technical writer. Transform rough engineering notes into polished API documentation following OpenAPI 3.1 conventions. Include request/response examples, error codes, and rate limit descriptions.',
    model: 'claude-opus-4',
    tags: ['documentation', 'api', 'openapi'],
    priceSats: 350,
    royaltyBps: 500,
    sellerAddress: '1SellerExampleAddress333333333333',
  },
  {
    promptText: 'You are a SQL optimization expert. Given a slow query and its EXPLAIN plan, identify bottlenecks and rewrite the query for maximum performance. Include index recommendations and estimated improvements.',
    model: 'claude-sonnet-4',
    tags: ['sql', 'optimization', 'database'],
    priceSats: 400,
    royaltyBps: 500,
    sellerAddress: '1SellerExampleAddress444444444444',
  },
  {
    promptText: 'You are a penetration testing assistant. Given a target URL and scope definition, generate a structured reconnaissance report covering: DNS enumeration, subdomain discovery, technology fingerprinting, and potential attack vectors. Output in JSON format.',
    model: 'claude-opus-4',
    tags: ['security', 'pentest', 'recon'],
    priceSats: 1000,
    royaltyBps: 800,
    sellerAddress: '1SellerExampleAddress555555555555',
  },
];

console.log(`[SEED] Seeding ${seeds.length} listings into ${dbPath}`);

for (const seed of seeds) {
  const listing = createListing(db, seed);
  console.log(`  + ${listing.id} | ${listing.model} | ${listing.tags.join(', ')} | ${listing.priceSats} sats`);
}

console.log('[SEED] Done.');
closeDb();
