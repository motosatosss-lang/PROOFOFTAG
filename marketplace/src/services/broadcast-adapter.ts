import { createHash } from 'crypto';
import type { BroadcastResult } from '../types/index.js';

export interface IBroadcaster {
  broadcastTx(txHex: string): Promise<BroadcastResult>;
}

/**
 * Mock broadcaster for testing and development.
 * Returns deterministic txid = sha256(txHex).
 */
export class MockBroadcaster implements IBroadcaster {
  public broadcastLog: string[] = [];

  async broadcastTx(txHex: string): Promise<BroadcastResult> {
    const txid = createHash('sha256').update(txHex).digest('hex');
    this.broadcastLog.push(txHex);
    return { txid, status: 'success' };
  }
}

/**
 * Real broadcaster wrapping SmartBroadcaster from the oracle module.
 * Enabled via USE_REAL_BROADCASTER=true.
 */
export class RealBroadcaster implements IBroadcaster {
  private smartBroadcaster: any;

  constructor(smartBroadcasterInstance: any) {
    this.smartBroadcaster = smartBroadcasterInstance;
  }

  async broadcastTx(txHex: string): Promise<BroadcastResult> {
    try {
      const result = await this.smartBroadcaster.broadcastTx(txHex, 0);
      return {
        txid: result.txid ?? createHash('sha256').update(txHex).digest('hex'),
        status: 'success',
      };
    } catch (err: any) {
      return {
        txid: '',
        status: 'error',
        error: err.message ?? 'broadcast_failed',
      };
    }
  }
}

/**
 * Factory: create the appropriate broadcaster based on config.
 */
export function createBroadcaster(useReal: boolean): IBroadcaster {
  if (useReal) {
    // Lazy import to avoid requiring oracle deps when not needed
    console.log('[BROADCASTER] Real mode — ensure SmartBroadcaster is configured');
    // In production, instantiate SmartBroadcaster here
    // For now, fall back to mock with a warning
    console.warn('[BROADCASTER] SmartBroadcaster integration pending — using mock');
    return new MockBroadcaster();
  }
  return new MockBroadcaster();
}
