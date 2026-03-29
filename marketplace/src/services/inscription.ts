import { createHash } from 'crypto';
import { Transaction, PrivateKey, P2PKH, Script } from '@bsv/sdk';

export interface InscriptionPayload {
  p: 'prompt-v1';
  model: string;
  tags: string[];
  price: number;
  royalty: number;
  hash: string;
}

export interface InscriptionOpts {
  promptText: string;
  model: string;
  tags: string[];
  priceSats: number;
  royaltyBps: number;
  wif: string;
  utxo: {
    txid: string;
    vout: number;
    satoshis: number;
    script: string;
  };
}

export interface InscriptionResult {
  txHex: string;
  payload: InscriptionPayload;
}

/**
 * Build a 1Sat Ordinals inscription TX.
 *
 * Inscribes a JSON metadata envelope with the prompt hash (NOT the full prompt text).
 * Uses OP_FALSE OP_IF ... OP_ENDIF envelope format.
 */
export function buildInscriptionTx(opts: InscriptionOpts): InscriptionResult {
  const promptHash = createHash('sha256').update(opts.promptText, 'utf-8').digest('hex');

  const payload: InscriptionPayload = {
    p: 'prompt-v1',
    model: opts.model,
    tags: opts.tags,
    price: opts.priceSats,
    royalty: opts.royaltyBps,
    hash: promptHash,
  };

  const payloadJson = JSON.stringify(payload);
  const contentType = 'application/json';

  // Build inscription envelope script chunks:
  // OP_FALSE OP_IF OP_PUSH "ord" OP_PUSH 1 OP_PUSH <content-type> OP_0 OP_PUSH <data> OP_ENDIF
  const ordHex = Buffer.from('ord').toString('hex');
  const contentTypeHex = Buffer.from(contentType).toString('hex');
  const dataHex = Buffer.from(payloadJson).toString('hex');

  // Combine with P2PKH script for the 1-sat output
  const privKey = PrivateKey.fromWif(opts.wif);
  const pubKey = privKey.toPublicKey();

  // The inscription output has 1 satoshi
  // Standard P2PKH locking script + inscription envelope appended
  const inscriptionScript = new Script();

  // P2PKH part
  inscriptionScript.writeOpCode(118);  // OP_DUP
  inscriptionScript.writeOpCode(169);  // OP_HASH160
  inscriptionScript.writeBin(pubKey.toHash());
  inscriptionScript.writeOpCode(136);  // OP_EQUALVERIFY
  inscriptionScript.writeOpCode(172);  // OP_CHECKSIG

  // Inscription envelope (after OP_CHECKSIG, non-executable)
  inscriptionScript.writeOpCode(0);    // OP_FALSE
  inscriptionScript.writeOpCode(99);   // OP_IF
  inscriptionScript.writeBin(Buffer.from('ord'));
  inscriptionScript.writeOpCode(1);    // OP_PUSH 1 (content-type marker)
  inscriptionScript.writeBin(Buffer.from(contentType));
  inscriptionScript.writeOpCode(0);    // OP_0 (separator)
  inscriptionScript.writeBin(Buffer.from(payloadJson));
  inscriptionScript.writeOpCode(104);  // OP_ENDIF

  const tx = new Transaction();

  // Input: spend the funding UTXO
  tx.addInput({
    sourceTransaction: undefined,
    sourceTXID: opts.utxo.txid,
    sourceOutputIndex: opts.utxo.vout,
    unlockingScript: new Script(),
    sequence: 0xffffffff,
  });

  // Output 0: 1-sat inscription
  tx.addOutput({
    lockingScript: inscriptionScript,
    satoshis: 1,
  });

  // Output 1: change back to sender (minus fee)
  const fee = Math.ceil((tx.toBinary().length + 150) * 0.5); // 0.5 sat/byte estimate
  const change = opts.utxo.satoshis - 1 - fee;
  if (change > 546) { // dust threshold
    const changeScript = new P2PKH().lock(pubKey.toHash());
    tx.addOutput({
      lockingScript: changeScript,
      satoshis: change,
    });
  }

  // Sign input 0
  tx.inputs[0].unlockingScriptTemplate = new P2PKH().unlock(privKey);

  const txHex = tx.toHex();

  return { txHex, payload };
}
