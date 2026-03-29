import { describe, it, expect } from 'vitest';
import { computePromptSaleSplit, validatePromptSaleOutputs } from '../../src/contracts/promptSale.js';

describe('PromptSale Contract Logic', () => {
  describe('computePromptSaleSplit', () => {
    it('price=500 bps=500 → seller=475 platform=25', () => {
      const { sellerAmount, platformFee } = computePromptSaleSplit({
        sellerAddress: 'seller',
        platformAddress: 'platform',
        priceSats: 500,
        royaltyBps: 500,
      });

      expect(sellerAmount).toBe(475);
      expect(platformFee).toBe(25);
      expect(sellerAmount + platformFee).toBe(500);
    });

    it('price=1000 bps=250 → seller=975 platform=25', () => {
      const { sellerAmount, platformFee } = computePromptSaleSplit({
        sellerAddress: 'seller',
        platformAddress: 'platform',
        priceSats: 1000,
        royaltyBps: 250,
      });

      expect(sellerAmount).toBe(975);
      expect(platformFee).toBe(25);
    });

    it('zero royalty → all to seller', () => {
      const { sellerAmount, platformFee } = computePromptSaleSplit({
        sellerAddress: 'seller',
        platformAddress: 'platform',
        priceSats: 1000,
        royaltyBps: 0,
      });

      expect(sellerAmount).toBe(1000);
      expect(platformFee).toBe(0);
    });
  });

  describe('validatePromptSaleOutputs', () => {
    const params = {
      sellerAddress: 'seller_hash160',
      platformAddress: 'platform_hash160',
      priceSats: 500,
      royaltyBps: 500,
    };

    it('valid outputs pass', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'seller_hash160', satoshis: 475 },
        { address: 'platform_hash160', satoshis: 25 },
      ]);
      expect(result.valid).toBe(true);
    });

    it('overpayment is valid', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'seller_hash160', satoshis: 500 },
        { address: 'platform_hash160', satoshis: 50 },
      ]);
      expect(result.valid).toBe(true);
    });

    it('seller underpaid fails', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'seller_hash160', satoshis: 400 },
        { address: 'platform_hash160', satoshis: 25 },
      ]);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Seller underpaid');
    });

    it('platform underpaid fails', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'seller_hash160', satoshis: 475 },
        { address: 'platform_hash160', satoshis: 10 },
      ]);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Platform underpaid');
    });

    it('missing seller output fails', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'platform_hash160', satoshis: 25 },
      ]);
      expect(result.valid).toBe(false);
    });

    it('missing platform output fails when fee > 0', () => {
      const result = validatePromptSaleOutputs(params, [
        { address: 'seller_hash160', satoshis: 475 },
      ]);
      expect(result.valid).toBe(false);
    });

    it('missing platform output ok when fee = 0', () => {
      const zeroFeeParams = { ...params, royaltyBps: 0 };
      const result = validatePromptSaleOutputs(zeroFeeParams, [
        { address: 'seller_hash160', satoshis: 500 },
      ]);
      expect(result.valid).toBe(true);
    });
  });
});
