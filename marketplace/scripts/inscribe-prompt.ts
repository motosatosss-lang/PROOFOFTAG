import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { buildInscriptionTx } from '../src/services/inscription.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const wif = process.env.MAINNET_WIF;
if (!wif) {
  console.error('[INSCRIBE] Missing MAINNET_WIF');
  process.exit(1);
}

// Example inscription — replace with real UTXO and prompt data
const result = buildInscriptionTx({
  promptText: 'You are an expert code reviewer...',
  model: 'claude-opus-4',
  tags: ['code-review', 'security'],
  priceSats: 500,
  royaltyBps: 500,
  wif,
  utxo: {
    txid: '0000000000000000000000000000000000000000000000000000000000000000',
    vout: 0,
    satoshis: 10000,
    script: '',
  },
});

console.log('[INSCRIBE] Inscription TX built');
console.log('  Protocol:', result.payload.p);
console.log('  Model:', result.payload.model);
console.log('  Hash:', result.payload.hash);
console.log('  Hex length:', result.txHex.length);
console.log('\n  To broadcast, use SmartBroadcaster or submit to ARC manually.');
