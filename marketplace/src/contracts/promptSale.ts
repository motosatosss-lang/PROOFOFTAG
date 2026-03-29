/**
 * PromptSale — sCrypt OrdinalLock smart contract for prompt marketplace.
 *
 * Locks a listing UTXO. The `buy()` method enforces the payment split:
 *   - Seller receives (price - fee)
 *   - Platform receives fee = price * royaltyBps / 10000
 *
 * Usage with scrypt-ts:
 *   import { PromptSale } from './promptSale.js';
 *   const instance = new PromptSale(sellerPubKey, platformPubKey, price, royaltyBps);
 *   // Deploy: lock into a UTXO
 *   // Buy: spend the UTXO with correct outputs
 *
 * NOTE: scrypt-ts requires compilation via its CLI toolchain.
 * For MVP, the split logic is also implemented in payment-verifier.ts
 * for server-side verification without on-chain enforcement.
 */

// ── sCrypt contract definition ──────────────────────────────
// This is the contract source. To compile, run:
//   npx scrypt-cli compile src/contracts/promptSale.ts

/*
import {
  SmartContract,
  method,
  prop,
  PubKey,
  assert,
  Utils,
  hash160,
  hash256,
} from 'scrypt-ts';

export class PromptSale extends SmartContract {
  @prop()
  seller: PubKey;

  @prop()
  platform: PubKey;

  @prop()
  price: bigint;

  @prop()
  royaltyBps: bigint;

  constructor(seller: PubKey, platform: PubKey, price: bigint, royaltyBps: bigint) {
    super(...arguments);
    this.seller = seller;
    this.platform = platform;
    this.price = price;
    this.royaltyBps = royaltyBps;
  }

  @method()
  public buy() {
    const fee = (this.price * this.royaltyBps) / 10000n;
    const sellerAmount = this.price - fee;

    const expectedOutputs =
      Utils.buildPublicKeyHashOutput(hash160(this.seller), sellerAmount) +
      Utils.buildPublicKeyHashOutput(hash160(this.platform), fee);

    assert(
      this.ctx.hashOutputs === hash256(expectedOutputs),
      'Output mismatch: seller/platform split incorrect'
    );
  }
}
*/

// ── Pure TypeScript equivalent (for MVP without sCrypt compiler) ──

export interface PromptSaleParams {
  sellerAddress: string;   // hash160 hex of seller pubkey
  platformAddress: string; // hash160 hex of platform pubkey
  priceSats: number;
  royaltyBps: number;
}

/**
 * Compute the expected output split for a PromptSale contract.
 * This mirrors the on-chain contract logic for off-chain verification.
 */
export function computePromptSaleSplit(params: PromptSaleParams): {
  sellerAmount: number;
  platformFee: number;
} {
  const platformFee = Math.floor((params.priceSats * params.royaltyBps) / 10_000);
  const sellerAmount = params.priceSats - platformFee;
  return { sellerAmount, platformFee };
}

/**
 * Validate that a set of TX outputs matches the expected PromptSale split.
 */
export function validatePromptSaleOutputs(
  params: PromptSaleParams,
  outputs: Array<{ address: string; satoshis: number }>
): { valid: boolean; error?: string } {
  const { sellerAmount, platformFee } = computePromptSaleSplit(params);

  const sellerOutput = outputs.find(o => o.address === params.sellerAddress);
  const platformOutput = outputs.find(o => o.address === params.platformAddress);

  if (!sellerOutput || sellerOutput.satoshis < sellerAmount) {
    return { valid: false, error: `Seller underpaid: expected ${sellerAmount}, got ${sellerOutput?.satoshis ?? 0}` };
  }

  if (platformFee > 0 && (!platformOutput || platformOutput.satoshis < platformFee)) {
    return { valid: false, error: `Platform underpaid: expected ${platformFee}, got ${platformOutput?.satoshis ?? 0}` };
  }

  return { valid: true };
}
