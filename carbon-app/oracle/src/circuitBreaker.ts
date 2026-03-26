/**
 * Carbon-Flow: Circuit Breaker — Proteccion de Treasury
 *
 * Monitorea el estado del sistema y dispara una parada de emergencia
 * si se detectan condiciones anomalas:
 *
 *   1. Treasury Balance Drop: Si el saldo baja mas de X% en Y segundos
 *   2. Error Rate Spike: Si la tasa de error supera el 10%
 *   3. TPS Collapse: Si TPS cae a 0 durante mas de 30 segundos
 *   4. Memory Pressure: Si el uso de memoria supera el umbral
 *
 * Estados del Circuit Breaker:
 *   CLOSED  — Sistema operando normalmente
 *   OPEN    — Sistema detenido por anomalia
 *   HALF    — Probando recuperacion (N TXs de prueba)
 */

type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface CircuitBreakerConfig {
  // Treasury protection
  treasuryDropThresholdPct: number;  // Max drop % antes de trip (default: 20)
  treasuryCheckIntervalMs: number;   // Intervalo de chequeo (default: 10000)

  // Error rate
  errorRateThresholdPct: number;     // Max error rate % (default: 10)
  errorWindowMs: number;             // Ventana de calculo (default: 30000)

  // TPS collapse
  tpsCollapseTimeoutMs: number;      // Tiempo sin TXs antes de trip (default: 30000)

  // Memory
  memoryThresholdMb: number;         // Max heap usage MB (default: 1024)

  // Recovery
  halfOpenTestCount: number;         // TXs de prueba en HALF_OPEN (default: 10)
  cooldownMs: number;                // Tiempo en OPEN antes de HALF_OPEN (default: 60000)
}

interface CircuitEvent {
  timestamp: number;
  type: 'trip' | 'recover' | 'half_open' | 'manual_reset';
  reason: string;
  state: CircuitState;
}

interface CircuitStats {
  state: CircuitState;
  tripCount: number;
  lastTripReason: string;
  lastTripAt: number;
  uptime: number;
  totalDowntimeMs: number;
  events: CircuitEvent[];
  treasuryBalance: number;
  errorRate: number;
  memoryUsageMb: number;
}

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private config: CircuitBreakerConfig;
  private events: CircuitEvent[] = [];
  private tripCount = 0;
  private lastTripReason = '';
  private lastTripAt = 0;
  private totalDowntimeMs = 0;
  private downtimeStart = 0;

  // Treasury tracking
  private treasuryBalance = 0;
  private treasuryHistory: { ts: number; balance: number }[] = [];

  // Error tracking
  private errorWindow: { ts: number; success: boolean }[] = [];

  // TPS tracking
  private lastTxTimestamp = Date.now();

  // Callbacks
  private onTrip: ((reason: string) => void) | null = null;
  private onRecover: (() => void) | null = null;

  // Monitoring interval
  private monitorInterval: ReturnType<typeof setInterval> | null = null;

  // Half-open test counter
  private halfOpenTestsRemaining = 0;

  private startTime = Date.now();

  constructor(config?: Partial<CircuitBreakerConfig>) {
    this.config = {
      treasuryDropThresholdPct: 20,     // Restored to production value — detect gradual drain
      treasuryCheckIntervalMs: 10_000,
      errorRateThresholdPct: 10,        // Restored to production value — catch systematic failures
      errorWindowMs: 30_000,
      tpsCollapseTimeoutMs: 30_000,     // Restored to 30s — detect broadcast disconnection fast
      memoryThresholdMb: 1024,          // Restored to 1GB — prevent heap bloat
      halfOpenTestCount: 10,
      cooldownMs: 60_000,
      ...config,
    };
  }

  /**
   * Registra callbacks para trip y recovery.
   */
  setHandlers(handlers: {
    onTrip?: (reason: string) => void;
    onRecover?: () => void;
  }): void {
    if (handlers.onTrip) this.onTrip = handlers.onTrip;
    if (handlers.onRecover) this.onRecover = handlers.onRecover;
  }

  /**
   * Inicia el monitoreo periodico.
   */
  start(): void {
    if (this.monitorInterval) return;

    this.startTime = Date.now();
    this.monitorInterval = setInterval(() => {
      this.check();
    }, this.config.treasuryCheckIntervalMs);

    console.log(`  [CircuitBreaker] CLOSED — Monitoreo activo cada ${this.config.treasuryCheckIntervalMs / 1000}s`);
  }

  /**
   * Detiene el monitoreo.
   */
  stop(): void {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
  }

  /**
   * Retorna si el sistema puede procesar TXs.
   */
  isAllowed(): boolean {
    if (this.state === 'CLOSED') return true;
    if (this.state === 'HALF_OPEN') {
      if (this.halfOpenTestsRemaining > 0) {
        this.halfOpenTestsRemaining--;
        return true;
      }
      return false;
    }
    return false; // OPEN
  }

  /**
   * Reporta el resultado de una TX al circuit breaker.
   */
  recordTx(success: boolean): void {
    const now = Date.now();
    this.lastTxTimestamp = now;

    this.errorWindow.push({ ts: now, success });
    // Prune ventana
    this.errorWindow = this.errorWindow.filter(
      (e) => now - e.ts < this.config.errorWindowMs
    );

    // Si estamos en HALF_OPEN y las pruebas pasan, recuperar
    if (this.state === 'HALF_OPEN' && this.halfOpenTestsRemaining <= 0) {
      const recentErrors = this.errorWindow.filter((e) => !e.success).length;
      const recentTotal = this.errorWindow.length;
      const errorRate = recentTotal > 0 ? (recentErrors / recentTotal) * 100 : 0;

      if (errorRate < this.config.errorRateThresholdPct) {
        this.recover('Error rate normalizada en HALF_OPEN');
      } else {
        this.trip(`Error rate ${errorRate.toFixed(1)}% persiste en HALF_OPEN`);
      }
    }
  }

  /**
   * Actualiza el saldo del Treasury (simulado o real via API).
   */
  updateTreasuryBalance(balanceSats: number): void {
    const now = Date.now();
    this.treasuryBalance = balanceSats;
    this.treasuryHistory.push({ ts: now, balance: balanceSats });

    // Mantener solo ultimos 100 registros
    if (this.treasuryHistory.length > 100) {
      this.treasuryHistory.shift();
    }
  }

  /**
   * Chequeo periodico de todas las condiciones.
   */
  private check(): void {
    // Si estamos en OPEN, verificar cooldown para pasar a HALF_OPEN
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastTripAt >= this.config.cooldownMs) {
        this.halfOpen();
      }
      return;
    }

    // 1. Treasury Balance Drop
    this.checkTreasuryDrop();

    // 2. Error Rate
    this.checkErrorRate();

    // 3. TPS Collapse
    this.checkTpsCollapse();

    // 4. Memory Pressure
    this.checkMemory();
  }

  /**
   * Verifica si el saldo del Treasury bajo demasiado rapido.
   * Fix 5: Usa TASA DE GASTO en vez de drop absoluto.
   * Solo dispara si el gasto excede 2x la tasa esperada,
   * lo que indica un bug o ataque, no operacion normal.
   */
  private checkTreasuryDrop(): void {
    if (this.treasuryHistory.length < 2) return;

    const recent = this.treasuryHistory[this.treasuryHistory.length - 1];
    const oldest = this.treasuryHistory[0];
    const timespanMs = recent.ts - oldest.ts;

    if (timespanMs <= 0 || oldest.balance <= 0) return;

    // Calcular tasa de gasto por segundo
    const spent = oldest.balance - recent.balance;
    if (spent <= 0) return; // Balance subio o se mantuvo — todo bien

    const spendRatePerSec = (spent / timespanMs) * 1000;

    // Umbral: gasto catastrofico = mas del X% del balance en la ventana de chequeo
    const thresholdPct = this.config.treasuryDropThresholdPct;
    const dropPct = (spent / oldest.balance) * 100;

    // Solo trip si: (a) drop supera umbral Y (b) la tasa es anormalmente alta
    // Esto permite gasto sostenido normal (fees) pero detecta drenaje
    if (dropPct > thresholdPct && spendRatePerSec > oldest.balance * 0.001) {
      this.trip(
        `Treasury drain rate: ${spendRatePerSec.toFixed(0)} sats/s ` +
        `(${dropPct.toFixed(1)}% drop en ${(timespanMs / 1000).toFixed(0)}s) ` +
        `supera umbral de ${thresholdPct}%`
      );
    }
  }

  /**
   * Verifica la tasa de error.
   */
  private checkErrorRate(): void {
    if (this.errorWindow.length < 10) return; // Min muestra

    const errors = this.errorWindow.filter((e) => !e.success).length;
    const errorRate = (errors / this.errorWindow.length) * 100;

    if (errorRate > this.config.errorRateThresholdPct) {
      this.trip(
        `Error rate: ${errorRate.toFixed(1)}% ` +
        `(${errors}/${this.errorWindow.length} TXs fallidas) ` +
        `supera umbral de ${this.config.errorRateThresholdPct}%`
      );
    }
  }

  /**
   * Verifica si el TPS ha colapsado (sin TXs por mucho tiempo).
   */
  private checkTpsCollapse(): void {
    const silenceMs = Date.now() - this.lastTxTimestamp;

    if (silenceMs > this.config.tpsCollapseTimeoutMs) {
      this.trip(
        `TPS collapse: Sin transacciones por ${(silenceMs / 1000).toFixed(0)}s ` +
        `(umbral: ${this.config.tpsCollapseTimeoutMs / 1000}s)`
      );
    }
  }

  /**
   * Verifica la presion de memoria.
   */
  private checkMemory(): void {
    const heapUsedMb = process.memoryUsage().heapUsed / 1024 / 1024;

    if (heapUsedMb > this.config.memoryThresholdMb) {
      this.trip(
        `Memory pressure: ${heapUsedMb.toFixed(0)}MB heap ` +
        `supera umbral de ${this.config.memoryThresholdMb}MB`
      );
    }
  }

  /**
   * Dispara el circuit breaker — OPEN.
   */
  private trip(reason: string): void {
    if (this.state === 'OPEN') return; // Ya esta abierto

    this.state = 'OPEN';
    this.tripCount++;
    this.lastTripReason = reason;
    this.lastTripAt = Date.now();
    this.downtimeStart = Date.now();

    const event: CircuitEvent = {
      timestamp: Date.now(),
      type: 'trip',
      reason,
      state: 'OPEN',
    };
    this.events.push(event);
    if (this.events.length > 100) this.events.shift();

    console.log(`  [CircuitBreaker] TRIP! ${reason}`);

    if (this.onTrip) this.onTrip(reason);
  }

  /**
   * Pasa a HALF_OPEN para probar recuperacion.
   */
  private halfOpen(): void {
    this.state = 'HALF_OPEN';
    this.halfOpenTestsRemaining = this.config.halfOpenTestCount;

    const event: CircuitEvent = {
      timestamp: Date.now(),
      type: 'half_open',
      reason: `Cooldown de ${this.config.cooldownMs / 1000}s completado, probando recuperacion`,
      state: 'HALF_OPEN',
    };
    this.events.push(event);

    console.log(`  [CircuitBreaker] HALF_OPEN — Probando ${this.config.halfOpenTestCount} TXs`);
  }

  /**
   * Recuperacion — CLOSED.
   */
  private recover(reason: string): void {
    if (this.downtimeStart > 0) {
      this.totalDowntimeMs += Date.now() - this.downtimeStart;
      this.downtimeStart = 0;
    }

    this.state = 'CLOSED';

    const event: CircuitEvent = {
      timestamp: Date.now(),
      type: 'recover',
      reason,
      state: 'CLOSED',
    };
    this.events.push(event);

    console.log(`  [CircuitBreaker] RECOVERED — ${reason}`);

    if (this.onRecover) this.onRecover();
  }

  /**
   * Reset manual por operador.
   */
  manualReset(): void {
    if (this.downtimeStart > 0) {
      this.totalDowntimeMs += Date.now() - this.downtimeStart;
      this.downtimeStart = 0;
    }

    this.state = 'CLOSED';
    this.errorWindow = [];

    const event: CircuitEvent = {
      timestamp: Date.now(),
      type: 'manual_reset',
      reason: 'Reset manual por operador',
      state: 'CLOSED',
    };
    this.events.push(event);

    console.log(`  [CircuitBreaker] MANUAL RESET — Sistema reactivado`);

    if (this.onRecover) this.onRecover();
  }

  /**
   * Estadisticas del circuit breaker.
   */
  getStats(): CircuitStats {
    const now = Date.now();
    const heapUsedMb = process.memoryUsage().heapUsed / 1024 / 1024;

    const errors = this.errorWindow.filter((e) => !e.success).length;
    const errorRate = this.errorWindow.length > 0
      ? (errors / this.errorWindow.length) * 100
      : 0;

    return {
      state: this.state,
      tripCount: this.tripCount,
      lastTripReason: this.lastTripReason,
      lastTripAt: this.lastTripAt,
      uptime: now - this.startTime,
      totalDowntimeMs: this.totalDowntimeMs + (this.downtimeStart > 0 ? now - this.downtimeStart : 0),
      events: this.events.slice(-20),
      treasuryBalance: this.treasuryBalance,
      errorRate: Math.round(errorRate * 10) / 10,
      memoryUsageMb: Math.round(heapUsedMb),
    };
  }

  /**
   * Estado actual.
   */
  getState(): CircuitState {
    return this.state;
  }
}
