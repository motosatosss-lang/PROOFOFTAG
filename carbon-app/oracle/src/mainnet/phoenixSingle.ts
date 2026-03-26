/**
 * OPERACIÓN FÉNIX v2 — Single UTXO Test + Fan-Out
 *
 * Paso 1: Toma el UTXO grande verificado y lo divide en 6 lanes.
 * Paso 2: Verifica el broadcast consultando WoC.
 *
 * Fuente de verdad: @bsv/sdk (BIP143)
 * Fee rate: 0.5 sat/byte
 */

import { PrivateKey, P2PKH, Transaction } from '@bsv/sdk';
import * as https from 'https';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const CONFIRM = process.argv.includes('--confirm');
const FEE_RATE = 0.5;
const TARGET_LANES = 6;
const OUTPUT_FILE = path.join(__dirname, '..', '..', 'data', 'phoenix-utxos.json');

// Known good UTXO (verified on WoC: 462 confirmations, unspent)
const SOURCE_UTXO = {
  txid: '32c30be7cd10e610197eb58b7aefbfa9e594684c06de7b6e4e12a5dc804bdf8b',
  vout: 1,
  satoshis: 99729253,
};

function httpPostBinary(url: string, body: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    let settled = false;
    const deadline = setTimeout(() => {
      if (!settled) { settled = true; req.destroy(); reject(new Error('Timeout 15s')); }
    }, 15_000);

    const req = https.request({
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': body.length },
    }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        resolve(`${res.statusCode}|${data}`);
      });
    });
    req.on('error', (err) => {
      if (settled) return; settled = true; clearTimeout(deadline); reject(err);
    });
    req.write(body);
    req.end();
  });
}

function httpGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function main() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║  OPERACIÓN FÉNIX v2 — Fan-Out desde UTXO verificado    ║
║  1 UTXO (0.997 BSV) → ${TARGET_LANES} lanes                          ║
║  @bsv/sdk BIP143 | ${FEE_RATE} sat/byte                        ║
║  Mode: ${CONFIRM ? 'LIVE BROADCAST' : 'DRY RUN'}                                  ║
╚══════════════════════════════════════════════════════════╝
  `);

  const wif = process.env.MAINNET_WIF;
  if (!wif) { console.error('[FATAL] MAINNET_WIF not set'); process.exit(1); }

  const privKey = PrivateKey.fromWif(wif);
  const p2pkh = new P2PKH();
  const address = privKey.toAddress();
  const lockScript = p2pkh.lock(address);

  console.log(`[Phoenix] Address: ${address.toString()}`);
  console.log(`[Phoenix] Source UTXO: ${SOURCE_UTXO.txid}:${SOURCE_UTXO.vout} (${SOURCE_UTXO.satoshis} sats)`);

  // Build fan-out TX: 1 input → 6 outputs (equal distribution)
  const tx = new Transaction();

  tx.addInput({
    sourceTXID: SOURCE_UTXO.txid,
    sourceOutputIndex: SOURCE_UTXO.vout,
    unlockingScriptTemplate: p2pkh.unlock(privKey, 'all', false, SOURCE_UTXO.satoshis, lockScript),
    sequence: 0xffffffff,
  });

  // Estimate size: ~148 (input) + 6*34 (outputs) + 10 (overhead) = ~362 bytes
  const estimatedSize = 148 + (TARGET_LANES * 34) + 10;
  const feeSats = Math.ceil(estimatedSize * FEE_RATE);
  const totalOutput = SOURCE_UTXO.satoshis - feeSats;
  const perLane = Math.floor(totalOutput / TARGET_LANES);

  console.log(`[Phoenix] Fee: ${feeSats} sats (${estimatedSize} bytes estimated)`);
  console.log(`[Phoenix] Per lane: ${perLane} sats (${(perLane / 1e8).toFixed(8)} BSV)`);

  // Add 6 equal outputs
  for (let i = 0; i < TARGET_LANES; i++) {
    const sats = i < TARGET_LANES - 1 ? perLane : (totalOutput - perLane * (TARGET_LANES - 1));
    tx.addOutput({ satoshis: sats, lockingScript: lockScript });
  }

  await tx.sign();
  const hex = tx.toHex();
  const realSize = hex.length / 2;
  const realFeeRate = feeSats / realSize;

  // Compute real TXID
  const crypto = require('crypto');
  const txBuf = Buffer.from(hex, 'hex');
  const hash1 = crypto.createHash('sha256').update(txBuf).digest();
  const hash2 = crypto.createHash('sha256').update(hash1).digest();
  const txid = Buffer.from(hash2).reverse().toString('hex');

  console.log(`\n[Phoenix] TX built:`);
  console.log(`  Size: ${realSize} bytes`);
  console.log(`  Fee: ${feeSats} sats (${realFeeRate.toFixed(3)} sat/byte)`);
  console.log(`  TXID: ${txid}`);
  console.log(`  Outputs: ${TARGET_LANES} × ${perLane} sats`);

  if (!CONFIRM) {
    console.log(`\n  [DRY RUN] Add --confirm to broadcast`);

    // Save planned UTXOs
    const planned = Array.from({ length: TARGET_LANES }, (_, i) => ({
      txid,
      vout: i,
      satoshis: i < TARGET_LANES - 1 ? perLane : (totalOutput - perLane * (TARGET_LANES - 1)),
    }));
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(planned, null, 2));
    console.log(`  Saved plan to: ${OUTPUT_FILE}`);
    process.exit(0);
  }

  // BROADCAST
  console.log(`\n[Phoenix] Broadcasting to ARC GorillaPool...`);
  const body = Buffer.from(hex, 'hex');
  const raw = await httpPostBinary('https://arc.gorillapool.io/v1/tx', body);
  const [statusCode, responseBody] = raw.split('|');

  console.log(`  HTTP ${statusCode}: ${responseBody.slice(0, 300)}`);

  let arcTxid = '';
  try {
    const json = JSON.parse(responseBody);
    arcTxid = json.txid || '';
    console.log(`  ARC txid: ${arcTxid}`);
    console.log(`  ARC status: ${json.txStatus}`);
  } catch {
    console.log(`  (non-JSON response)`);
  }

  // Wait and verify on WoC
  console.log(`\n[Phoenix] Waiting 10s for propagation...`);
  await new Promise(r => setTimeout(r, 10_000));

  const verifyTxid = arcTxid || txid;
  console.log(`[Phoenix] Verifying on WoC: ${verifyTxid}`);
  try {
    const wocData = await httpGet(`https://api.whatsonchain.com/v1/bsv/main/tx/hash/${verifyTxid}`);
    if (wocData && wocData.length > 10) {
      const wocJson = JSON.parse(wocData);
      if (wocJson.txid) {
        console.log(`  ✓ VERIFIED ON CHAIN — confirmations: ${wocJson.confirmations}`);
      } else {
        console.log(`  ⚠ Response but no txid (mempool pending)`);
      }
    } else {
      console.log(`  ⚠ Not yet visible on WoC (may still be in mempool)`);
    }
  } catch (e: any) {
    console.log(`  ⚠ WoC check: ${e.message}`);
  }

  // Check balance
  try {
    const walletAddr = process.env.MAINNET_WALLET_ADDRESS || process.env.MAINNET_ADDRESS || '';
    const balData = walletAddr ? await httpGet(`https://api.whatsonchain.com/v1/bsv/main/address/${walletAddr}/balance`) : '(no wallet address configured)';
    console.log(`  Balance: ${balData}`);
  } catch {}

  // Save new UTXOs
  const finalTxid = arcTxid || txid;
  const newUtxos = Array.from({ length: TARGET_LANES }, (_, i) => ({
    txid: finalTxid,
    vout: i,
    satoshis: i < TARGET_LANES - 1 ? perLane : (totalOutput - perLane * (TARGET_LANES - 1)),
  }));
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(newUtxos, null, 2));
  console.log(`\n[Phoenix] Saved ${TARGET_LANES} UTXOs to: ${OUTPUT_FILE}`);

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`OPERACIÓN FÉNIX v2 — COMPLETADA`);
  console.log(`  Input:  1 × ${SOURCE_UTXO.satoshis} sats`);
  console.log(`  Output: ${TARGET_LANES} × ${perLane} sats`);
  console.log(`  Fee:    ${feeSats} sats`);
  console.log(`  TXID:   ${finalTxid}`);
  console.log(`${'═'.repeat(60)}`);
}

main().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
