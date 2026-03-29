import { Transaction, PrivateKey, P2PKH, Script } from '@bsv/sdk';
import { computePromptSaleSplit, type PromptSaleParams } from './promptSale.js';

export interface DeployOpts {
  params: PromptSaleParams;
  wif: string;
  utxo: {
    txid: string;
    vout: number;
    satoshis: number;
    script: string;
  };
}

export interface DeployResult {
  txHex: string;
  contractUtxo: {
    txid: string;
    vout: number;
    satoshis: number;
  };
}

/**
 * Deploy a PromptSale contract by locking funds into a UTXO.
 *
 * For MVP, this creates a standard P2PKH output with the listing price.
 * In production with sCrypt compiled, this would use the contract's locking script.
 */
export function buildDeployTx(opts: DeployOpts): DeployResult {
  const privKey = PrivateKey.fromWif(opts.wif);
  const pubKey = privKey.toPublicKey();

  const tx = new Transaction();

  tx.addInput({
    sourceTransaction: undefined,
    sourceTXID: opts.utxo.txid,
    sourceOutputIndex: opts.utxo.vout,
    unlockingScript: new Script(),
    sequence: 0xffffffff,
  });

  // Output 0: contract UTXO (locked with listing price)
  const lockScript = new P2PKH().lock(pubKey.toHash());
  tx.addOutput({
    lockingScript: lockScript,
    satoshis: opts.params.priceSats,
  });

  // Output 1: change
  const estSize = 250; // estimated tx size
  const fee = Math.ceil(estSize * 0.5);
  const change = opts.utxo.satoshis - opts.params.priceSats - fee;
  if (change > 546) {
    tx.addOutput({
      lockingScript: new P2PKH().lock(pubKey.toHash()),
      satoshis: change,
    });
  }

  tx.inputs[0].unlockingScriptTemplate = new P2PKH().unlock(privKey);

  const txHex = tx.toHex();
  const txid = tx.id('hex') as string;

  return {
    txHex,
    contractUtxo: {
      txid,
      vout: 0,
      satoshis: opts.params.priceSats,
    },
  };
}

export interface BuyOpts {
  contractUtxo: {
    txid: string;
    vout: number;
    satoshis: number;
    script: string;
  };
  params: PromptSaleParams;
  buyerWif: string;
  buyerUtxo: {
    txid: string;
    vout: number;
    satoshis: number;
    script: string;
  };
}

/**
 * Build a TX that spends the contract UTXO and pays seller + platform.
 */
export function buildBuyTx(opts: BuyOpts): { txHex: string } {
  const { sellerAmount, platformFee } = computePromptSaleSplit(opts.params);
  const buyerPrivKey = PrivateKey.fromWif(opts.buyerWif);

  const tx = new Transaction();

  // Input 0: buyer's funding UTXO
  tx.addInput({
    sourceTransaction: undefined,
    sourceTXID: opts.buyerUtxo.txid,
    sourceOutputIndex: opts.buyerUtxo.vout,
    unlockingScript: new Script(),
    sequence: 0xffffffff,
  });

  // Output 0: pay seller
  tx.addOutput({
    lockingScript: new P2PKH().lock(Buffer.from(opts.params.sellerAddress, 'hex')),
    satoshis: sellerAmount,
  });

  // Output 1: pay platform
  if (platformFee > 0) {
    tx.addOutput({
      lockingScript: new P2PKH().lock(Buffer.from(opts.params.platformAddress, 'hex')),
      satoshis: platformFee,
    });
  }

  // Output 2: change to buyer
  const estSize = 400;
  const fee = Math.ceil(estSize * 0.5);
  const totalInput = opts.buyerUtxo.satoshis;
  const totalOutput = sellerAmount + platformFee;
  const change = totalInput - totalOutput - fee;
  if (change > 546) {
    tx.addOutput({
      lockingScript: new P2PKH().lock(buyerPrivKey.toPublicKey().toHash()),
      satoshis: change,
    });
  }

  tx.inputs[0].unlockingScriptTemplate = new P2PKH().unlock(buyerPrivKey);

  return { txHex: tx.toHex() };
}
