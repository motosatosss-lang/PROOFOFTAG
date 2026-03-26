// ============================================================
// CARBONCHAIN Sentinel — Telegram Alert Service
//
// Monitors mission health and sends alerts to Telegram:
//   - Balance warnings (0.7 BSV) and critical (0.55 BSV)
//   - Zig latency degradation (10 consecutive > 0.6ms)
//   - WebSocket heartbeat loss (> 10s)
//   - Hourly guard report (tonnage, batches, balance)
//
// Config via .env:
//   TELEGRAM_BOT_TOKEN=<bot token from @BotFather>
//   TELEGRAM_CHAT_ID=<your chat or group ID>
//
// Usage:
//   const sentinel = new Sentinel(config);
//   sentinel.start();
//   sentinel.onTx(txData);
//   sentinel.onStats(statsData);
// ============================================================

import * as https from 'https';

// -----------------------------------------------------------
// Emoji constants (avoid encoding issues on Windows)
// -----------------------------------------------------------

const E = {
  GREEN: '\u{1F7E2}',     // green circle
  RED: '\u{1F534}',       // red circle
  YELLOW: '\u{1F7E1}',    // yellow circle
  SIREN: '\u{1F6A8}',     // siren
  STOP: '\u{1F6D1}',      // stop sign
  ZAP: '\u{26A1}',        // lightning
  WARN: '\u{26A0}\uFE0F', // warning
  HEART: '\u{1F49A}',     // green heart
  BROKEN: '\u{1F494}',    // broken heart
  CLOCK: '\u{1F550}',     // clock
  GLOBE: '\u{1F30D}',     // globe
  PACKAGE: '\u{1F4E6}',   // package
  MONEY: '\u{1F4B0}',     // money bag
  CASH: '\u{1F4B8}',      // money wings
  CHART: '\u{1F4CA}',     // chart
  LINK: '\u{1F517}',      // link
  CHECK: '\u{2705}',      // check mark
  CLIP: '\u{1F4CB}',      // clipboard
};

// -----------------------------------------------------------
// Types
// -----------------------------------------------------------

export interface SentinelConfig {
  botToken: string;
  chatId: string;
  balanceWarnBsv: number;
  balanceCriticalBsv: number;
  zigLatencyThresholdMs: number;
  zigLatencyStreakLimit: number;
  heartbeatTimeoutMs: number;
  guardIntervalMs: number;
  alertCooldownMs: number;
}

export interface MissionTxData {
  txid: string | null;
  merkleRoot: string;
  readings: number;
  feeSats: number;
  sizeBytes: number;
  zigNs: number;
  latencyMs: number;
  batchNumber: number;
  sessionSpentSats: number;
  remainingBudgetSats: number;
}

export interface MissionStatsData {
  mode: string;
  elapsedSeconds: number;
  totalBatches: number;
  totalSuccess: number;
  totalFailed: number;
  sessionSpentSats: number;
  sessionSpentBsv: number;
  remainingBudgetSats: number;
  walletBalanceSats: number;
  utxoCount: number;
  totalTonnage: number;
  totalReadings: number;
  totalBytesOnChain: number;
  lastTxid: string | null;
  zigEngine: string;
  safeStop: boolean;
  safeStopReason: string | null;
  uptimeHours: number;
  avgZigNs: number;
  avgLatencyMs: number;
}

type AlertLevel = 'info' | 'warning' | 'critical';

// -----------------------------------------------------------
// Default config
// -----------------------------------------------------------

const SATS_PER_BSV = 100_000_000;

const DEFAULT_CONFIG: SentinelConfig = {
  botToken: '',
  chatId: '',
  balanceWarnBsv: 0.1,       // Warn when wallet drops below 0.1 BSV (aligned with session hard cap 0.05)
  balanceCriticalBsv: 0.06,  // Critical at 0.06 BSV — recommend Safe Stop before hard cap triggers
  zigLatencyThresholdMs: 0.6,
  zigLatencyStreakLimit: 10,
  heartbeatTimeoutMs: 10_000,
  guardIntervalMs: 3_600_000,
  alertCooldownMs: 300_000,
};

// -----------------------------------------------------------
// Sentinel
// -----------------------------------------------------------

export class Sentinel {
  private config: SentinelConfig;
  private running = false;

  private guardTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null;

  private lastStats: MissionStatsData | null = null;
  private zigLatencyStreak = 0;
  private lastHeartbeat = Date.now();
  private startedAt = Date.now();

  private lastAlertTs: Record<string, number> = {};
  private lifetimeTxCount: number | null = null;
  private readonly WALLET_ADDRESS = process.env.MAINNET_WALLET_ADDRESS
    || process.env.MAINNET_ADDRESS
    || (() => { console.warn('[Security] No MAINNET_WALLET_ADDRESS in env. Sentinel WoC lookups disabled.'); return ''; })();
  private readonly PREV_SESSION_CO2 = parseFloat(process.env.PREV_SESSION_CO2 || '5.43');

  private balanceWarnSent = false;
  private balanceCriticalSent = false;
  private heartbeatLostSent = false;

  constructor(config: Partial<SentinelConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // -------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------

  start(): void {
    if (this.running) return;

    if (!this.config.botToken || !this.config.chatId) {
      console.log('[Sentinel] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set. Alerts disabled.');
      return;
    }

    this.running = true;
    this.startedAt = Date.now();
    console.log('[Sentinel] Telegram alerts active.');
    console.log('[Sentinel] Chat ID: ' + this.config.chatId);
    console.log('[Sentinel] Balance warn: ' + this.config.balanceWarnBsv + ' BSV | critical: ' + this.config.balanceCriticalBsv + ' BSV');
    console.log('[Sentinel] Zig threshold: ' + this.config.zigLatencyThresholdMs + 'ms x ' + this.config.zigLatencyStreakLimit + ' streak');
    console.log('[Sentinel] Heartbeat timeout: ' + this.config.heartbeatTimeoutMs + 'ms');
    console.log('[Sentinel] Guard report every ' + (this.config.guardIntervalMs / 60_000) + ' min');

    this.send('info',
      E.GREEN + ' <b>CARBONCHAIN Sentinel Online</b>\n\n' +
      'Mission monitoring active.\n' +
      'Balance warn: ' + this.config.balanceWarnBsv + ' BSV\n' +
      'Balance critical: ' + this.config.balanceCriticalBsv + ' BSV\n' +
      'Guard report: every ' + (this.config.guardIntervalMs / 60_000) + ' min',
    );

    this.guardTimer = setInterval(() => this.sendGuardReport(), this.config.guardIntervalMs);
    this.startHeartbeatWatchdog();
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;

    if (this.guardTimer) { clearInterval(this.guardTimer); this.guardTimer = null; }
    if (this.heartbeatTimer) { clearTimeout(this.heartbeatTimer); this.heartbeatTimer = null; }

    this.send('info', E.RED + ' <b>CARBONCHAIN Sentinel Offline</b>\nMission monitoring stopped.');
    console.log('[Sentinel] Stopped.');
  }

  // -------------------------------------------------------
  // Data ingestion (called by mission24h)
  // -------------------------------------------------------

  onTx(tx: MissionTxData): void {
    if (!this.running) return;

    this.lastHeartbeat = Date.now();
    if (this.heartbeatLostSent) {
      this.heartbeatLostSent = false;
      this.send('info', E.HEART + ' <b>Heartbeat Restored</b>\nMainNet connection recovered.');
    }

    const zigMs = tx.zigNs / 1_000_000;
    if (zigMs > this.config.zigLatencyThresholdMs) {
      this.zigLatencyStreak++;
      if (this.zigLatencyStreak >= this.config.zigLatencyStreakLimit) {
        this.sendCooldown('zig_latency', 'warning',
          E.ZAP + ' <b>Zig Latency Degradation</b>\n\n' +
          this.zigLatencyStreak + ' consecutive batches above ' + this.config.zigLatencyThresholdMs + 'ms\n' +
          'Last: ' + zigMs.toFixed(3) + 'ms\n' +
          'Batch #' + tx.batchNumber,
        );
      }
    } else {
      this.zigLatencyStreak = 0;
    }
  }

  onStats(stats: MissionStatsData): void {
    if (!this.running) return;
    this.lastStats = stats;

    this.lastHeartbeat = Date.now();

    const balanceBsv = stats.walletBalanceSats / SATS_PER_BSV;

    if (balanceBsv <= this.config.balanceCriticalBsv && !this.balanceCriticalSent) {
      this.balanceCriticalSent = true;
      this.send('critical',
        E.SIREN + ' <b>CRITICAL - BALANCE LOW</b>\n\n' +
        'Balance: <b>' + balanceBsv.toFixed(6) + ' BSV</b>\n' +
        'Threshold: ' + this.config.balanceCriticalBsv + ' BSV\n' +
        'Session spent: ' + stats.sessionSpentSats.toLocaleString() + ' sats\n\n' +
        E.WARN + ' Recommend immediate Safe Stop!',
      );
    } else if (balanceBsv <= this.config.balanceWarnBsv && !this.balanceWarnSent) {
      this.balanceWarnSent = true;
      this.send('warning',
        E.YELLOW + ' <b>Balance Warning</b>\n\n' +
        'Balance: <b>' + balanceBsv.toFixed(6) + ' BSV</b>\n' +
        'Threshold: ' + this.config.balanceWarnBsv + ' BSV\n' +
        'UTXOs remaining: ' + stats.utxoCount + '\n' +
        'Session spent: ' + stats.sessionSpentSats.toLocaleString() + ' sats',
      );
    }

    if (stats.safeStop) {
      this.sendCooldown('safe_stop', 'critical',
        E.STOP + ' <b>SAFE STOP ACTIVATED</b>\n\n' +
        'Reason: ' + escapeHtml(stats.safeStopReason || 'Unknown') + '\n' +
        'Batches completed: ' + stats.totalBatches + '\n' +
        'Last TXID: <code>' + (stats.lastTxid || 'none') + '</code>\n' +
        'Total spent: ' + stats.sessionSpentSats.toLocaleString() + ' sats',
      );
    }

    if (stats.totalBatches > 20 && stats.totalFailed > 0) {
      const failRate = stats.totalFailed / stats.totalBatches;
      if (failRate > 0.05) {
        this.sendCooldown('fail_rate', 'warning',
          E.WARN + ' <b>Failure Rate Elevated</b>\n\n' +
          'Failed: ' + stats.totalFailed + ' / ' + stats.totalBatches +
          ' (' + (failRate * 100).toFixed(1) + '%)\n' +
          'Last TXID: <code>' + (stats.lastTxid?.substring(0, 16) || 'none') + '</code>',
        );
      }
    }
  }

  // -------------------------------------------------------
  // WhatsOnChain — Lifetime TX count
  // -------------------------------------------------------

  private fetchLifetimeTxCount(): Promise<number | null> {
    return new Promise((resolve) => {
      const options = {
        hostname: 'api.whatsonchain.com',
        port: 443,
        path: '/v1/bsv/main/address/' + this.WALLET_ADDRESS + '/history',
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      };

      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', (chunk: Buffer) => { body += chunk.toString(); });
        res.on('end', () => {
          try {
            const history = JSON.parse(body);
            if (Array.isArray(history)) {
              this.lifetimeTxCount = history.length;
              resolve(this.lifetimeTxCount);
            } else {
              resolve(this.lifetimeTxCount);
            }
          } catch { resolve(this.lifetimeTxCount); }
        });
      });

      req.on('error', () => resolve(this.lifetimeTxCount));
      req.setTimeout(10_000, () => { req.destroy(); resolve(this.lifetimeTxCount); });
      req.end();
    });
  }

  // -------------------------------------------------------
  // Guard Report (hourly)
  // -------------------------------------------------------

  private async sendGuardReport(): Promise<void> {
    const s = this.lastStats;
    if (!s) {
      this.send('info', E.CLIP + ' <b>Guard Report</b>\nNo stats available yet.');
      return;
    }

    // Fetch lifetime TX count from WhatsOnChain before report
    await this.fetchLifetimeTxCount();

    const balanceBsv = s.walletBalanceSats / SATS_PER_BSV;
    const uptimeH = (s.elapsedSeconds / 3600).toFixed(1);
    const successRate = s.totalBatches > 0
      ? ((s.totalSuccess / s.totalBatches) * 100).toFixed(1)
      : '0';
    const avgZigMs = (s.avgZigNs / 1_000_000).toFixed(3);
    const lifetimeCo2 = this.PREV_SESSION_CO2 + s.totalTonnage;
    const lifetimeTxLine = this.lifetimeTxCount !== null
      ? E.CHART + ' <b>Lifetime TXs: ' + this.lifetimeTxCount.toLocaleString() + '</b> (on-chain)\n'
      : '';
    const lifetimeCo2Line = E.GLOBE + ' <b>Lifetime CO2: ' + lifetimeCo2.toFixed(2) + ' tonnes</b>\n';
    const statusLine = s.safeStop
      ? E.STOP + ' SAFE STOP: ' + escapeHtml(s.safeStopReason || '')
      : E.CHECK + ' Status: NOMINAL';

    this.send('info',
      E.CLIP + ' <b>CARBONCHAIN Guard Report</b>\n\n' +
      lifetimeTxLine +
      lifetimeCo2Line +
      '\n' +
      E.CLOCK + ' Uptime: <b>' + uptimeH + 'h</b>\n' +
      E.GLOBE + ' Session CO2: <b>' + s.totalTonnage.toFixed(4) + ' tonnes</b>\n' +
      E.PACKAGE + ' Batches: <b>' + s.totalBatches.toLocaleString() + '</b> (' + successRate + '% OK)\n' +
      E.MONEY + ' Balance: <b>' + balanceBsv.toFixed(6) + ' BSV</b>\n' +
      E.CASH + ' Session spent: ' + s.sessionSpentSats.toLocaleString() + ' sats\n' +
      E.CHART + ' Readings: ' + s.totalReadings.toLocaleString() + '\n' +
      E.ZAP + ' Zig avg: ' + avgZigMs + 'ms\n' +
      E.LINK + ' UTXOs: ' + s.utxoCount + '\n' +
      statusLine,
    );
  }

  // -------------------------------------------------------
  // Heartbeat Watchdog
  // -------------------------------------------------------

  private startHeartbeatWatchdog(): void {
    const check = () => {
      // Guard BEFORE and AFTER async work to prevent timer leak on stop().
      // Race scenario: stop() fires between the running check and setTimeout.
      // Solution: re-check running right before scheduling next timer.
      if (!this.running) return;

      const elapsed = Date.now() - this.lastHeartbeat;
      if (elapsed > this.config.heartbeatTimeoutMs && !this.heartbeatLostSent) {
        this.heartbeatLostSent = true;
        this.send('critical',
          E.BROKEN + ' <b>Heartbeat Lost</b>\n\n' +
          'No data received for ' + (elapsed / 1000).toFixed(1) + 's\n' +
          'MainNet connection may be down.\n' +
          'Check mission process and network.',
        );
      }

      // Re-check after send — stop() may have been called during send()
      if (!this.running) return;
      this.heartbeatTimer = setTimeout(check, 5000);
    };

    this.heartbeatTimer = setTimeout(check, this.config.heartbeatTimeoutMs);
  }

  // -------------------------------------------------------
  // Telegram API
  // -------------------------------------------------------

  private send(_level: AlertLevel, message: string): void {
    this.sendTelegram(message);
    console.log('[Sentinel] [' + _level.toUpperCase() + '] Alert sent');
  }

  // -------------------------------------------------------
  // Gear change notification (public, called by mission)
  // -------------------------------------------------------

  notifyGearChange(
    prevGear: string,
    newGear: string,
    label: string,
    intervalMs: number,
    batchesPerHour: number,
    estimatedBsvPerHour: number,
  ): void {
    if (!this.running) return;

    const isHyperdrive = newGear === 'x25';
    const icon = isHyperdrive ? E.SIREN : E.ZAP;
    const gearUp = parseInt(newGear.substring(1)) > parseInt(prevGear.substring(1));

    this.send('info',
      icon + ' <b>GEAR SHIFT: ' + prevGear.toUpperCase() + ' ' + (gearUp ? '\u{2192}' : '\u{2193}') + ' ' + newGear.toUpperCase() + '</b>\n\n' +
      E.ZAP + ' Mode: <b>' + label + '</b>\n' +
      E.CLOCK + ' Interval: ' + intervalMs + 'ms\n' +
      E.PACKAGE + ' Rate: ~' + batchesPerHour.toLocaleString() + ' batch/h\n' +
      E.CASH + ' Est. cost: ~' + estimatedBsvPerHour.toFixed(6) + ' BSV/h\n' +
      (isHyperdrive ? '\n' + E.WARN + ' <b>HYPERDRIVE ACTIVE</b> — Monitor fuel!' : ''),
    );
  }

  private sendCooldown(key: string, level: AlertLevel, message: string): void {
    const now = Date.now();
    const last = this.lastAlertTs[key] || 0;
    if (now - last < this.config.alertCooldownMs) return;

    this.lastAlertTs[key] = now;
    this.send(level, message);
  }

  private sendTelegram(text: string): void {
    const payload = JSON.stringify({
      chat_id: this.config.chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });

    const options = {
      hostname: 'api.telegram.org',
      port: 443,
      path: '/bot' + this.config.botToken + '/sendMessage',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          console.error('[Sentinel] Telegram API error ' + res.statusCode + ': ' + body.substring(0, 200));
        }
      });
    });

    req.on('error', (err) => {
      console.error('[Sentinel] Telegram request failed: ' + err.message);
    });

    req.write(payload);
    req.end();
  }

  // -------------------------------------------------------
  // Status
  // -------------------------------------------------------

  isRunning(): boolean {
    return this.running;
  }

  /** Public alert: send arbitrary message to Telegram */
  sendAlert(text: string): void {
    this.sendTelegram(text);
  }

  /** Force an immediate guard report (called by TelegramCommander /report) */
  forceGuardReport(): void {
    this.sendGuardReport();
  }

  getStatus(): {
    running: boolean;
    zigStreak: number;
    lastHeartbeat: number;
    balanceWarnSent: boolean;
    balanceCriticalSent: boolean;
    heartbeatLostSent: boolean;
  } {
    return {
      running: this.running,
      zigStreak: this.zigLatencyStreak,
      lastHeartbeat: this.lastHeartbeat,
      balanceWarnSent: this.balanceWarnSent,
      balanceCriticalSent: this.balanceCriticalSent,
      heartbeatLostSent: this.heartbeatLostSent,
    };
  }
}

// -----------------------------------------------------------
// Helpers
// -----------------------------------------------------------

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
