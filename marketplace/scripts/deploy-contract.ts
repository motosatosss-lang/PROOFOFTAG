import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { buildDeployTx } from '../src/contracts/deploy.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const wif = process.env.MAINNET_WIF;
const platformAddress = process.env.PLATFORM_ADDRESS;

if (!wif || !platformAddress) {
  console.error('[DEPLOY] Missing MAINNET_WIF or PLATFORM_ADDRESS');
  process.exit(1);
}

// Example deployment — replace with real UTXO
const result = buildDeployTx({
  params: {
    sellerAddress: 'abcdef1234567890abcdef1234567890abcdef12', // hash160 of seller pubkey
    platformAddress,
    priceSats: 500,
    royaltyBps: 500,
  },
  wif,
  utxo: {
    txid: '0000000000000000000000000000000000000000000000000000000000000000',
    vout: 0,
    satoshis: 10000,
    script: '',
  },
});

console.log('[DEPLOY] Contract TX built');
console.log('  TXID:', result.contractUtxo.txid);
console.log('  Vout:', result.contractUtxo.vout);
console.log('  Sats:', result.contractUtxo.satoshis);
console.log('  Hex length:', result.txHex.length);
console.log('\n  To broadcast, use SmartBroadcaster or submit to ARC manually.');
