/**
 * Carbon-Flow: SmartBudget — Control de Presupuesto para MainNet
 *
 * FASE 10 — Motor Hibrido Carbonchain
 *
 * Gestiona el gasto de BSV en MainNet con dos modos de operacion
 * y un kill-switch de emergencia para proteger el presupuesto.
 *
 * MODOS:
 *   Marketing (Individual):
 *     - TXs individuales para record de 2,500 TPS
 *     - Gasto max: 30 BSV (~3B sats)
 *     - Para demos, benchmarks, y PR de velocidad
 *
 *   Eficiencia (Batching Zig):
 *     - Master TXs agrupando 100 lecturas por TX
 *     - Gasto max: 0.1 BSV/dia (~10M sats/dia)
 *     - Para operacion continua en produccion
 *
 * KILL-SWITCH:
 *   Si balance de la wallet < 50 BSV → parada total automatica.
 *   Protege la reserva de seguridad del proyecto.
 *
 * ECONOMIA (100 BSV presupuesto):
 *   - 50 BSV: Reserva de seguridad (intocable)
 *   - 30 BSV: Marketing burst (record TPS)
 *   - 20 BSV: Operacion eficiente (~200 dias a 0.1 BSV/dia)
 */

// --- Interfaces ---

export type BudgetMode = 'marketing' | 'efficiency';

interface BudgetConfig {
  totalBudgetBsv: number;       // Presupuesto total (default: 100 BSV)
  reserveBsv: number;           // Reserva de seguridad (default: 50 BSV)
  marketingMaxBsv: number;      // Max gasto en modo marketing (default: 30 BSV)
  efficiencyMaxPerDayBsv: number; // Max gasto diario en eficiencia (default: 0.1 BSV)
  killSwitchThresholdBsv: number; // Kill-switch threshold (default: 50 BSV)
  checkIntervalMs: number;      // Intervalo de verificacion (default: 30000)
}

interface BudgetSpending {
  totalSpentSats: number;
  marketingSpentSats: number;
  efficiencySpentSats: number;
  todaySpentSats: number;
  todayDate: string;
  txCount: number;
  masterTxCount: number;
}

interface BudgetLimits {
  marketingRemainingBsv: number;
  efficiencyRemainingTodayBsv: number;
  totalRemainingBsv: number;
  estimatedDaysRemaining: number;
  killSwitchActive: boolean;
}

export interface BudgetStats {
  mode: BudgetMode;
  config: BudgetConfig;
  spending: BudgetSpending;
  limits: BudgetLimits;
  walletBalanceBsv: number;
  costPerTxSats: number;
  costPerMasterTxSats: number;
  savingsVsIndividualPct: number;
}

// --- SmartBudget ---

export class SmartBudget {
  private mode: BudgetMode = 'efficiency';
  private config: BudgetConfig;
  private spending: BudgetSpending;
  private walletBalanceSats: number;
  private killSwitchActive = false;
  private checkInterval: ReturnType<typeof setInterval> | null = null;

  // Callbacks
  private onKillSwitch: ((reason: string) => void) | null = null;
  private onModeSwitch: ((mode: BudgetMode) => void) | null = null;

  // Cost tracking (aligned with real observed fees — 0.5 sat/byte)
  private readonly INDIVIDUAL_TX_COST_SATS = 140;   // ~279 bytes × 0.5 sat/byte (observed in mission logs)
  private readonly MASTER_TX_COST_SATS = 140;        // ~279 bytes × 0.5 sat/byte (aligned with actual broadcast)

  private readonly SATS_PER_BSV = 100_000_000;

  constructor(config?: Partial<BudgetConfig>) {
    this.config = {
      totalBudgetBsv: 100,
      reserveBsv: 50,
      marketingMaxBsv: 30,
      efficiencyMaxPerDayBsv: 0.1,
      killSwitchThresholdBsv: 50,
      checkIntervalMs: 30_000,
      ...config,
    };

    this.spending = {
      totalSpentSats: 0,
      marketingSpentSats: 0,
      efficiencySpentSats: 0,
      todaySpentSats: 0,
      todayDate: this.todayStr(),
      txCount: 0,
      masterTxCount: 0,
    };

    this.walletBalanceSats = this.config.totalBudgetBsv * this.SATS_PER_BSV;
  }

  /**
   * Registra handlers para eventos.
   */
  setHandlers(handlers: {
    onKillSwitch?: (reason: string) => void;
    onModeSwitch?: (mode: BudgetMode) => void;
  }): void {
    if (handlers.onKillSwitch) this.onKillSwitch = handlers.onKillSwitch;
    if (handlers.onModeSwitch) this.onModeSwitch = handlers.onModeSwitch;
  }

  /**
   * Inicia el monitoreo periodico del presupuesto.
   */
  start(): void {
    if (this.checkInterval) return;

    this.checkInterval = setInterval(() => {
      this.checkBudget();
    }, this.config.checkIntervalMs);

    console.log(`  [SmartBudget] Modo: ${this.mode.toUpperCase()}`);
    console.log(`  [SmartBudget] Presupuesto: ${this.config.totalBudgetBsv} BSV`);
    console.log(`  [SmartBudget] Reserva: ${this.config.reserveBsv} BSV (kill-switch)`);
    console.log(`  [SmartBudget] Marketing max: ${this.config.marketingMaxBsv} BSV`);
    console.log(`  [SmartBudget] Eficiencia max/dia: ${this.config.efficiencyMaxPerDayBsv} BSV`);
  }

  /**
   * Detiene el monitoreo.
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Verifica si una TX puede ser emitida segun el presupuesto.
   * Retorna true si esta permitida, false si se excede el presupuesto.
   */
  canSpend(isMasterTx: boolean): boolean {
    if (this.killSwitchActive) return false;

    // Reset diario
    this.resetDailyIfNeeded();

    const cost = isMasterTx ? this.MASTER_TX_COST_SATS : this.INDIVIDUAL_TX_COST_SATS;

    if (this.mode === 'marketing') {
      const marketingMax = this.config.marketingMaxBsv * this.SATS_PER_BSV;
      if (this.spending.marketingSpentSats + cost > marketingMax) {
        console.log('  [SmartBudget] Marketing budget agotado. Cambiando a eficiencia.');
        this.switchMode('efficiency');
        return this.canSpend(isMasterTx); // Reintentar en modo eficiencia
      }
    }

    if (this.mode === 'efficiency') {
      const dailyMax = this.config.efficiencyMaxPerDayBsv * this.SATS_PER_BSV;
      if (this.spending.todaySpentSats + cost > dailyMax) {
        return false; // Limite diario alcanzado
      }
    }

    return true;
  }

  /**
   * Registra el gasto de una TX.
   */
  recordSpend(isMasterTx: boolean): void {
    const cost = isMasterTx ? this.MASTER_TX_COST_SATS : this.INDIVIDUAL_TX_COST_SATS;

    this.spending.totalSpentSats += cost;
    this.spending.todaySpentSats += cost;
    this.walletBalanceSats -= cost;

    if (this.mode === 'marketing') {
      this.spending.marketingSpentSats += cost;
      this.spending.txCount++;
    } else {
      this.spending.efficiencySpentSats += cost;
      this.spending.masterTxCount++;
    }
  }

  /**
   * Actualiza el balance de la wallet (desde API real).
   */
  updateBalance(balanceSats: number): void {
    this.walletBalanceSats = balanceSats;
  }

  /**
   * Cambia el modo de operacion.
   */
  switchMode(newMode: BudgetMode): void {
    if (this.mode === newMode) return;
    this.mode = newMode;
    console.log(`  [SmartBudget] Modo cambiado a: ${newMode.toUpperCase()}`);
    if (this.onModeSwitch) this.onModeSwitch(newMode);
  }

  /**
   * Retorna el modo actual.
   */
  getMode(): BudgetMode {
    return this.mode;
  }

  /**
   * Verificacion periodica del presupuesto.
   */
  private checkBudget(): void {
    this.resetDailyIfNeeded();

    const balanceBsv = this.walletBalanceSats / this.SATS_PER_BSV;

    // Kill-switch: balance bajo reserva
    if (balanceBsv < this.config.killSwitchThresholdBsv) {
      this.triggerKillSwitch(
        `Balance ${balanceBsv.toFixed(2)} BSV < reserva ${this.config.killSwitchThresholdBsv} BSV`
      );
    }
  }

  /**
   * Activa el kill-switch — parada total.
   */
  private triggerKillSwitch(reason: string): void {
    if (this.killSwitchActive) return;

    this.killSwitchActive = true;
    console.log(`  [SmartBudget] KILL-SWITCH ACTIVADO: ${reason}`);

    if (this.onKillSwitch) this.onKillSwitch(reason);
  }

  /**
   * Reset manual del kill-switch (requiere intervencion humana).
   */
  resetKillSwitch(): void {
    this.killSwitchActive = false;
    console.log('  [SmartBudget] Kill-switch desactivado manualmente.');
  }

  /**
   * Reset del contador diario si cambio de dia.
   */
  private resetDailyIfNeeded(): void {
    const today = this.todayStr();
    if (this.spending.todayDate !== today) {
      this.spending.todaySpentSats = 0;
      this.spending.todayDate = today;
    }
  }

  private todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * Estadisticas completas del presupuesto.
   */
  getStats(): BudgetStats {
    const walletBsv = this.walletBalanceSats / this.SATS_PER_BSV;
    const marketingRemaining = (this.config.marketingMaxBsv * this.SATS_PER_BSV
      - this.spending.marketingSpentSats) / this.SATS_PER_BSV;
    const efficiencyRemaining = (this.config.efficiencyMaxPerDayBsv * this.SATS_PER_BSV
      - this.spending.todaySpentSats) / this.SATS_PER_BSV;
    const totalRemaining = (walletBsv - this.config.reserveBsv);

    const avgDailyCostBsv = this.mode === 'efficiency'
      ? this.config.efficiencyMaxPerDayBsv
      : 1; // Estimado marketing ~1 BSV/dia

    const daysRemaining = avgDailyCostBsv > 0
      ? Math.floor(Math.max(0, totalRemaining) / avgDailyCostBsv)
      : 0;

    // Ahorro vs individual
    const individualCostForMasterTxs = this.spending.masterTxCount * 100 * this.INDIVIDUAL_TX_COST_SATS;
    const actualMasterCost = this.spending.masterTxCount * this.MASTER_TX_COST_SATS;
    const savingsPct = individualCostForMasterTxs > 0
      ? Math.round((1 - actualMasterCost / individualCostForMasterTxs) * 100)
      : 0;

    return {
      mode: this.mode,
      config: { ...this.config },
      spending: { ...this.spending },
      limits: {
        marketingRemainingBsv: Math.max(0, marketingRemaining),
        efficiencyRemainingTodayBsv: Math.max(0, efficiencyRemaining),
        totalRemainingBsv: Math.max(0, totalRemaining),
        estimatedDaysRemaining: daysRemaining,
        killSwitchActive: this.killSwitchActive,
      },
      walletBalanceBsv: Math.round(walletBsv * 100_000_000) / 100_000_000,
      costPerTxSats: this.INDIVIDUAL_TX_COST_SATS,
      costPerMasterTxSats: this.MASTER_TX_COST_SATS,
      savingsVsIndividualPct: savingsPct,
    };
  }
}
