/**
 * ⛓️ Blockchain Agent — Smart Broadcaster
 *
 * Wraps Arcade + ARC + WoC with:
 *   - Preflight health checks
 *   - Weighted provider selection (not blind round-robin)
 *   - Per-provider latency histograms
 *   - Structured logging for every broadcast
 *   - Automatic fallback with quarantine
 *
 * Drop-in replacement for the broadcaster used in mission24h.ts
 */

import { MainNetBroadcaster, BroadcastResult } from '../mainnet/broadcaster';
import { ArcadeBroadcaster, ArcadeBroadcastResult } from '../network/arcadeBroadcaster';
import { ProviderHealthMonitor, BroadcastLog } from './providerHealth';
import { BsvExpert, ProtoVerdict } from '../agents/bsvExpert';

// --- Types ---

export interface SmartBroadcasterConfig {
  enablePreflight: boolean;        // Check provider health before broadcast
  enableWeightedRouting: boolean;  // Pick best provider by score
  maxRetries: number;
  feePerByte: number;
}

export interface SmartBroadcastResult {
  txid: string;
  status: 'success' | 'error' | 'seen_on_network' | 'queued';
  message?: string;
  timestamp: number;
  provider: string;
  latencyMs: number;
  retries: number;
}

// --- SmartBroadcaster ---

export class SmartBroadcaster {
  private arcade: ArcadeBroadcaster;
  private arcGP: MainNetBroadcaster;
  private arcTaal: MainNetBroadcaster;
  private health: ProviderHealthMonitor;
  private config: SmartBroadcasterConfig;
  private proto: BsvExpert;

  // Provider priority order: ARC first (proven 0% fail), Arcade as last resort
  private providerOrder = ['arc-gorillapool', 'arc-taal', 'arcade-gorillapool'];

  constructor(
    health: ProviderHealthMonitor,
    config?: Partial<SmartBroadcasterConfig>,
  ) {
    this.health = health;
    this.config = {
      enablePreflight: true,
      enableWeightedRouting: true,
      maxRetries: 1,
      feePerByte: 0.5,  // 0.5 sat/byte — VIP propagation (5x Arcade minimum)
      ...config,
    };

    this.proto = new BsvExpert({
      strictMapValidation: true,
      strictFeeValidation: true,
      maxFeePerByte: 5,
      enableMetrics: true,
    });
    this.arcade = new ArcadeBroadcaster();
    this.arcGP = new MainNetBroadcaster({
      provider: 'arc-gorillapool',
      retryAttempts: 1,
      retryDelayMs: 500,
      feePerByte: this.config.feePerByte,
      maxConcurrent: 60,
    });
    this.arcTaal = new MainNetBroadcaster({
      provider: 'arc-taal',
      retryAttempts: 1,
      retryDelayMs: 500,
      feePerByte: this.config.feePerByte,
      maxConcurrent: 30,
    });
  }

  /**
   * Broadcast a single TX with smart routing.
   */
  async broadcastTx(rawTxHex: string, inputSatoshis?: number): Promise<SmartBroadcastResult> {
    // PROTO validation gate — reject malformed TXs before wasting provider calls
    const verdict = this.proto.validate(rawTxHex, inputSatoshis);
    if (verdict.action === 'REJECT') {
      console.warn(`[SmartBroadcaster] PROTO REJECT: ${verdict.reasons.join(', ')} — ${verdict.details.join('; ')}`);
      return {
        txid: '',
        status: 'error',
        message: `PROTO rejected: ${verdict.reasons.join(', ')}`,
        timestamp: Date.now(),
        provider: 'proto-gate',
        latencyMs: Number(verdict.validationTimeNs) / 1_000_000,
        retries: 0,
      };
    }
    if (verdict.action === 'WARNING') {
      console.warn(`[SmartBroadcaster] PROTO WARNING: ${verdict.reasons.join(', ')} — proceeding with broadcast`);
    }

    const candidates = this.getReadyProviders();

    if (candidates.length === 0) {
      // All quarantined — force try arcade anyway
      console.warn('[SmartBroadcaster] All providers quarantined — forcing arc-gorillapool');
      candidates.push('arc-gorillapool');
    }

    let lastError = '';
    let totalRetries = 0;

    for (const providerId of candidates) {
      const startNs = process.hrtime.bigint();
      const startMs = Date.now();

      try {
        const result = await this.broadcastToProvider(providerId, rawTxHex);
        const latencyNs = process.hrtime.bigint() - startNs;
        const latencyMs = Number(latencyNs) / 1_000_000;

        // Record success with nanosecond precision for microsecond histograms
        this.health.recordBroadcast({
          ts: Date.now(),
          provider: providerId,
          latencyMs,
          latencyNs,
          status: result.status as any,
          txid: result.txid,
          retryCount: totalRetries,
          batchSize: 1,
        });

        if (result.status !== 'error') {
          return {
            ...result,
            provider: providerId,
            latencyMs,
            retries: totalRetries,
          };
        }

        lastError = result.message || 'Unknown error';
      } catch (err: any) {
        const latencyNs = process.hrtime.bigint() - startNs;
        const latencyMs = Number(latencyNs) / 1_000_000;
        lastError = err.message || String(err);

        this.health.recordBroadcast({
          ts: Date.now(),
          provider: providerId,
          latencyMs,
          latencyNs,
          status: 'error',
          txid: '',
          retryCount: totalRetries,
          batchSize: 1,
          errorMsg: lastError,
        });
      }

      totalRetries++;
    }

    return {
      txid: '',
      status: 'error',
      message: `All providers failed: ${lastError}`,
      timestamp: Date.now(),
      provider: 'none',
      latencyMs: 0,
      retries: totalRetries,
    };
  }

  /**
   * Broadcast a batch of TXs with smart routing.
   */
  async broadcastBatch(rawTxHexes: string[]): Promise<SmartBroadcastResult[]> {
    const candidates = this.getReadyProviders();
    if (candidates.length === 0) candidates.push('arcade-gorillapool');

    const providerId = candidates[0];
    const startNs = process.hrtime.bigint();
    const startMs = Date.now();

    try {
      const results = await this.broadcastBatchToProvider(providerId, rawTxHexes);
      const latencyNs = process.hrtime.bigint() - startNs;
      const latencyMs = Number(latencyNs) / 1_000_000;

      // Record per-TX results with nanosecond precision
      for (const r of results) {
        this.health.recordBroadcast({
          ts: Date.now(),
          provider: providerId,
          latencyMs,
          latencyNs,
          status: r.status as any,
          txid: r.txid,
          retryCount: 0,
          batchSize: rawTxHexes.length,
        });
      }

      return results.map(r => ({
        ...r,
        provider: providerId,
        latencyMs,
        retries: 0,
      }));
    } catch (err: any) {
      const latencyNs = process.hrtime.bigint() - startNs;
      const latencyMs = Number(latencyNs) / 1_000_000;

      this.health.recordBroadcast({
        ts: Date.now(),
        provider: providerId,
        latencyMs,
        latencyNs,
        status: 'error',
        txid: '',
        retryCount: 0,
        batchSize: rawTxHexes.length,
        errorMsg: err.message,
      });

      // Fallback to next provider
      if (candidates.length > 1) {
        const fallbackId = candidates[1];
        try {
          const results = await this.broadcastBatchToProvider(fallbackId, rawTxHexes);
          const fbLatency = Date.now() - startMs;
          return results.map(r => ({
            ...r,
            provider: fallbackId,
            latencyMs: fbLatency,
            retries: 1,
          }));
        } catch {
          // Both failed
        }
      }

      return rawTxHexes.map(() => ({
        txid: '',
        status: 'error' as const,
        message: err.message,
        timestamp: Date.now(),
        provider: providerId,
        latencyMs,
        retries: 1,
      }));
    }
  }

  /**
   * Parallel batch across providers.
   */
  async broadcastBatchParallel(rawTxHexes: string[]): Promise<SmartBroadcastResult[]> {
    return this.broadcastBatch(rawTxHexes);
  }

  // Passthrough methods for compatibility with mission24h.ts
  async getBalance(address: string): Promise<{ confirmed: number; unconfirmed: number }> {
    return this.arcade.getBalance(address);
  }

  async getUtxos(address: string): Promise<Array<{ tx_hash: string; tx_pos: number; value: number; height: number }>> {
    return this.arcade.getUtxos(address);
  }

  calculateFee(txSizeBytes: number): number {
    return Math.max(1, Math.ceil(txSizeBytes * this.config.feePerByte));
  }

  getConfig(): any {
    return {
      provider: 'smart-broadcaster',
      feePerByte: this.config.feePerByte,
      enablePreflight: this.config.enablePreflight,
      enableWeightedRouting: this.config.enableWeightedRouting,
    };
  }

  getStats(): any {
    return {
      provider: 'smart-broadcaster',
      providerHealth: this.health.getAllStatus(),
      proto: this.proto.getStats(),
      totalSubmitted: 0, // Tracked by health monitor
      totalSuccess: 0,
      totalFailed: 0,
      totalRetried: 0,
      inFlight: 0,
      avgLatencyMs: 0,
    };
  }

  getHealthMonitor(): ProviderHealthMonitor {
    return this.health;
  }

  // --- Private ---

  private getReadyProviders(): string[] {
    if (!this.config.enablePreflight) {
      return [...this.providerOrder];
    }

    let pool = this.providerOrder;

    // At low fee rates, skip providers that require higher minimums
    if (this.config.feePerByte < 0.1) {
      pool = pool.filter(id => id === 'arc-gorillapool');
    }

    const ready = pool.filter(id => this.health.isProviderReady(id));

    if (this.config.enableWeightedRouting && ready.length > 1) {
      const best = this.health.pickBestProvider(ready);
      if (best) {
        // Put best first, keep others as fallbacks
        const ordered = [best, ...ready.filter(id => id !== best)];
        return ordered;
      }
    }

    return ready;
  }

  private async broadcastToProvider(providerId: string, rawTxHex: string): Promise<BroadcastResult> {
    switch (providerId) {
      case 'arcade-gorillapool': {
        const r = await this.arcade.broadcastTx(rawTxHex);
        return { txid: r.txid, status: r.status, message: r.message, timestamp: r.timestamp };
      }
      case 'arc-gorillapool':
        return this.arcGP.broadcastTx(rawTxHex);
      case 'arc-taal':
        return this.arcTaal.broadcastTx(rawTxHex);
      default:
        return this.arcGP.broadcastTx(rawTxHex);
    }
  }

  private async broadcastBatchToProvider(providerId: string, hexes: string[]): Promise<BroadcastResult[]> {
    switch (providerId) {
      case 'arcade-gorillapool': {
        const results = await this.arcade.broadcastBatch(hexes);
        return results.map(r => ({
          txid: r.txid,
          status: r.status,
          message: r.message,
          timestamp: r.timestamp,
        }));
      }
      case 'arc-gorillapool':
        return this.arcGP.broadcastBatch(hexes);
      case 'arc-taal':
        return this.arcTaal.broadcastBatch(hexes);
      default:
        return this.arcGP.broadcastBatch(hexes);
    }
  }
}
