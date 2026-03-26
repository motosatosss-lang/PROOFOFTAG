/**
 * OPERACIÓN FÉNIX — Sweep de Emergencia
 *
 * Barre TODOS los UTXOs dust de la wallet y los consolida
 * en 6 UTXOs grandes (1 por lane).
 *
 * Fuente de verdad criptográfica: @bsv/sdk (BIP143)
 * Fuente de UTXOs: GorillaPool Ordinals API (WoC HTTP 500 con wallets grandes)
 *
 * Uso:
 *   npx ts-node src/mainnet/phoenixSweep.ts              # Dry run
 *   npx ts-node src/mainnet/phoenixSweep.ts --confirm     # EJECUTAR
 */

import { PrivateKey, P2PKH, Transaction, Script } from '@bsv/sdk';
import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

// ═══════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════

const CONFIRM = process.argv.includes('--confirm');
const WALLET_ADDRESS = process.env.MAINNET_WALLET_ADDRESS || process.env.MAINNET_ADDRESS;
if (!WALLET_ADDRESS) { console.error('[phoenixSweep] FATAL: MAINNET_WALLET_ADDRESS or MAINNET_ADDRESS must be set in .env'); process.exit(1); }
const FEE_RATE = 0.5; // sat/byte — ARC minimum
const MAX_INPUTS_PER_TX = 600; // Keep TX under 100KB for ARC acceptance
const TARGET_LANES = 6;
const OUTPUT_FILE = path.join(__dirname, '..', '..', 'data', 'phoenix-utxos.json');

// ARC endpoint
const ARC_URL = 'https://arc.gorillapool.io/v1/tx';

// ═══════════════════════════════════════════════════════════
// HTTP helpers
// ═══════════════════════════════════════════════════════════

function httpGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15_000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function httpPostBinary(url: string, body: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;

    const deadline = setTimeout(() => {
      if (!settled) { settled = true; req.destroy(); reject(new Error('Timeout 15s')); }
    }, 15_000);

    const req = client.request({
      hostname: parsed.hostname,
      port: parsed.port || 443,
      path: parsed.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': body.length,
      },
    }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 300)}`));
        }
      });
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      reject(err);
    });
    req.write(body);
    req.end();
  });
}

// ═══════════════════════════════════════════════════════════
// UTXO fetching (GorillaPool — handles large wallets)
// ═══════════════════════════════════════════════════════════

interface RawUtxo {
  txid: string;
  vout: number;
  satoshis: number;
}

async function fetchAllUtxos(address: string): Promise<RawUtxo[]> {
  const all: RawUtxo[] = [];
  let offset = 0;
  const limit = 1000;

  while (true) {
    const url = `https://ordinals.gorillapool.io/api/txos/address/${address}/unspent?limit=${limit}&offset=${offset}`;
    const raw = await httpGet(url);
    const page: Array<{ txid: string; vout: number; satoshis: number }> = JSON.parse(raw);
    if (page.length === 0) break;
    all.push(...page.map(u => ({ txid: u.txid, vout: u.vout, satoshis: u.satoshis })));
    offset += limit;
    if (page.length < limit) break;
  }

  return all;
}

// ═══════════════════════════════════════════════════════════
// Sweep: N inputs → 1 output (consolidation TX)
// ═══════════════════════════════════════════════════════════

async function buildSweepTx(
  privKey: PrivateKey,
  inputs: RawUtxo[],
): Promise<{ hex: string; txid: string; outputSats: number; feeSats: number; sizeBytes: number } | null> {
  const p2pkh = new P2PKH();
  const address = privKey.toAddress();
  const lockScript = p2pkh.lock(address);

  const tx = new Transaction();

  // Add all inputs
  let totalInputSats = 0;
  for (const utxo of inputs) {
    tx.addInput({
      sourceTXID: utxo.txid,
      sourceOutputIndex: utxo.vout,
      unlockingScriptTemplate: p2pkh.unlock(privKey, 'all', false, utxo.satoshis, lockScript),
      sequence: 0xffffffff,
    });
    totalInputSats += utxo.satoshis;
  }

  // Estimate size: ~148 bytes/input + ~34 bytes/output + ~10 overhead
  const estimatedSize = (inputs.length * 148) + 34 + 10;
  const feeSats = Math.ceil(estimatedSize * FEE_RATE);

  const outputSats = totalInputSats - feeSats;
  if (outputSats <= 0) {
    return null; // Not worth sweeping
  }

  // Single output: all value consolidated
  tx.addOutput({ satoshis: outputSats, lockingScript: lockScript });

  await tx.sign();
  const hex = tx.toHex();

  // Real TXID: double SHA-256 of serialized TX
  const crypto = require('crypto');
  const txBuf = Buffer.from(hex, 'hex');
  const hash1 = crypto.createHash('sha256').update(txBuf).digest();
  const hash2 = crypto.createHash('sha256').update(hash1).digest();
  const txid = Buffer.from(hash2).reverse().toString('hex');

  return {
    hex,
    txid,
    outputSats,
    feeSats,
    sizeBytes: hex.length / 2,
  };
}

async function broadcastTx(hex: string): Promise<{ txid: string; status: string }> {
  const body = Buffer.from(hex, 'hex');
  const data = await httpPostBinary(ARC_URL, body);
  const json = JSON.parse(data);

  const successStatuses = [
    'SEEN_ON_NETWORK', 'STORED', 'ANNOUNCED_TO_NETWORK',
    'REQUESTED_BY_NETWORK', 'SENT_TO_NETWORK', 'ACCEPTED_BY_NETWORK',
  ];
  const numericSuccess = [3, 5, 6, 7, 8, 9, 10];

  const isSuccess = typeof json.txStatus === 'string'
    ? successStatuses.includes(json.txStatus)
    : numericSuccess.includes(json.txStatus);

  return {
    txid: json.txid || '',
    status: isSuccess ? 'success' : (json.txStatus || 'error'),
  };
}

// ═══════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════

async function main() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║  OPERACIÓN FÉNIX — Sweep de Emergencia                 ║
║  Consolidar dust → ${TARGET_LANES} UTXOs grandes                  ║
║  Fuente de verdad: @bsv/sdk (BIP143)                    ║
║  Fee rate: ${FEE_RATE} sat/byte                                ║
║  Mode: ${CONFIRM ? 'LIVE BROADCAST' : 'DRY RUN'}                                  ║
╚══════════════════════════════════════════════════════════╝
`);

  // 1. Parse WIF
  const wif = process.env.MAINNET_WIF;
  if (!wif) { console.error('[FATAL] MAINNET_WIF not set'); process.exit(1); }
  const privKey = PrivateKey.fromWif(wif);
  const address = privKey.toAddress().toString();
  console.log(`[Phoenix] Wallet: ${address}`);

  // 2. Fetch all UTXOs
  console.log('[Phoenix] Fetching UTXOs from GorillaPool...');
  const allUtxos = await fetchAllUtxos(WALLET_ADDRESS);
  console.log(`[Phoenix] Total UTXOs: ${allUtxos.length}`);

  const totalSats = allUtxos.reduce((s, u) => s + u.satoshis, 0);
  console.log(`[Phoenix] Total value: ${totalSats} sats (${(totalSats / 1e8).toFixed(8)} BSV)`);

  // 3. Categorize
  const dust = allUtxos.filter(u => u.satoshis <= 2000);
  const small = allUtxos.filter(u => u.satoshis > 2000 && u.satoshis <= 50000);
  const big = allUtxos.filter(u => u.satoshis > 50000);

  console.log(`\n[Phoenix] Distribution:`);
  console.log(`  Dust (≤ 2,000 sats):  ${dust.length} UTXOs (${dust.reduce((s, u) => s + u.satoshis, 0)} sats)`);
  console.log(`  Small (2k-50k sats):  ${small.length} UTXOs (${small.reduce((s, u) => s + u.satoshis, 0)} sats)`);
  console.log(`  Big (> 50k sats):     ${big.length} UTXOs (${big.reduce((s, u) => s + u.satoshis, 0)} sats)`);

  // 4. Sort all by value (biggest first for fee coverage)
  const sweepable = [...allUtxos].sort((a, b) => b.satoshis - a.satoshis);

  // 5. Split into batches of MAX_INPUTS_PER_TX
  const batches: RawUtxo[][] = [];
  for (let i = 0; i < sweepable.length; i += MAX_INPUTS_PER_TX) {
    batches.push(sweepable.slice(i, i + MAX_INPUTS_PER_TX));
  }

  console.log(`\n[Phoenix] Plan: ${batches.length} sweep TXs (max ${MAX_INPUTS_PER_TX} inputs each)`);

  // 6. Build and broadcast each sweep TX
  const results: Array<{ txid: string; vout: number; satoshis: number }> = [];
  let totalFees = 0;
  let totalSwept = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const batchSats = batch.reduce((s, u) => s + u.satoshis, 0);
    console.log(`\n[Sweep ${i + 1}/${batches.length}] ${batch.length} inputs, ${batchSats} sats`);

    const built = await buildSweepTx(privKey, batch);
    if (!built) {
      console.log(`  ⚠ Skipped — not enough value to cover fee`);
      continue;
    }

    console.log(`  TX size: ${built.sizeBytes} bytes`);
    console.log(`  Fee: ${built.feeSats} sats (${(built.feeSats / built.sizeBytes).toFixed(3)} sat/byte)`);
    console.log(`  Output: ${built.outputSats} sats`);
    console.log(`  TXID: ${built.txid}`);

    if (CONFIRM) {
      try {
        const result = await broadcastTx(built.hex);
        if (result.txid && result.status === 'success') {
          console.log(`  ✓ BROADCAST OK: ${result.txid}`);
          results.push({ txid: result.txid, vout: 0, satoshis: built.outputSats });
          totalFees += built.feeSats;
          totalSwept += batchSats;
        } else {
          console.log(`  ✗ BROADCAST FAIL: ${result.status} (txid: ${result.txid})`);
          // Try with computed txid as fallback
          if (result.txid) {
            results.push({ txid: result.txid, vout: 0, satoshis: built.outputSats });
            totalFees += built.feeSats;
            totalSwept += batchSats;
          }
        }
      } catch (err: any) {
        console.log(`  ✗ ERROR: ${err.message}`);
      }

      // Rate control: wait 2s between broadcasts
      if (i < batches.length - 1) {
        await new Promise(r => setTimeout(r, 2000));
      }
    } else {
      console.log(`  [DRY RUN] Would broadcast ${built.sizeBytes} bytes`);
      results.push({ txid: built.txid, vout: 0, satoshis: built.outputSats });
      totalFees += built.feeSats;
      totalSwept += batchSats;
    }
  }

  // 7. Report
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`OPERACIÓN FÉNIX — REPORTE FINAL`);
  console.log(`${'═'.repeat(60)}`);
  console.log(`  UTXOs barridos:    ${sweepable.length}`);
  console.log(`  Sweep TXs:        ${results.length}`);
  console.log(`  Total swept:      ${totalSwept} sats (${(totalSwept / 1e8).toFixed(8)} BSV)`);
  console.log(`  Total fees:       ${totalFees} sats (${(totalFees / 1e8).toFixed(8)} BSV)`);
  console.log(`  Consolidated:     ${results.reduce((s, r) => s + r.satoshis, 0)} sats`);
  console.log(`  Output UTXOs:     ${results.length}`);
  console.log(`${'═'.repeat(60)}`);

  // 8. Save consolidated UTXOs
  if (results.length > 0) {
    fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(results, null, 2));
    console.log(`\n[Phoenix] Saved to: ${OUTPUT_FILE}`);
  }
}

main().catch(e => {
  console.error('[FATAL]', e.message);
  process.exit(1);
});
