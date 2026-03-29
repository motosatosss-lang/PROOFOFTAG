'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import NetworkHealth from '@/components/NetworkHealth';
import SpsChart, { SpsDataPoint } from '@/components/SpsChart';
import LaneHealth, { LaneData } from '@/components/LaneHealth';

/**
 * /admin/monitor — Dashboard Pro de Alta Densidad
 *
 * Monitoreo en tiempo real del motor Carbon-Flow:
 * - NetworkHealth: 4 cards (TPS, latencia, sats/byte, UTXO pool)
 * - SPS Chart: grafico de ingresos por segundo (ventana 60s)
 * - UTXO Pool status: detalles del pool y fan-outs
 * - Worker status: threads activos
 *
 * Usa el mismo patron de buffer 10 FPS de LiveFeed/Treasury.
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
const RENDER_INTERVAL_MS = 100; // 10 FPS
const SPS_BUFFER_SIZE = 600;    // 60s a 10 puntos/s

interface NetworkHealthData {
  currentTps: number;
  nodeLatencyMs: number;
  avgSatPerByte: number;
  utxoPoolSize: number;
  workerCount: number;
  tickIntervalMs: number;
}

interface UtxoPoolStats {
  total: number;
  available: number;
  locked: number;
  spent: number;
  fanOutCount: number;
  lowWatermark: number;
  recycled: number;
  laneCount?: number;
  targetSize?: number;
  lanes?: LaneData[];
}

interface EngineStats {
  engine: 'node' | 'zig';
  zigAvailable: boolean;
  totalOps: number;
  zigOps: number;
  nodeOps: number;
  zigTotalNs: number;
  nodeTotalNs: number;
  zigAvgNs: number;
  nodeAvgNs: number;
  cpuSavingsPct: number;
  speedupFactor: number;
}

interface BudgetStats {
  mode: 'marketing' | 'efficiency';
  spending: {
    totalSpentSats: number;
    marketingSpentSats: number;
    efficiencySpentSats: number;
    todaySpentSats: number;
    txCount: number;
    masterTxCount: number;
  };
  limits: {
    marketingRemainingBsv: number;
    efficiencyRemainingTodayBsv: number;
    totalRemainingBsv: number;
    estimatedDaysRemaining: number;
    killSwitchActive: boolean;
  };
  walletBalanceBsv: number;
  costPerTxSats: number;
  costPerMasterTxSats: number;
  savingsVsIndividualPct: number;
}

interface MasterTxStats {
  totalMasterTxs: number;
  totalReadingsBatched: number;
  avgReadingsPerTx: number;
  totalBytesEstimated: number;
  totalBytesSaved: number;
  savingsPct: number;
  avgMerkleProofDepth: number;
}

interface OracleStats {
  totalTx: number;
  successTx: number;
  failedTx: number;
  currentTps: number;
  avgTps: number;
  peakTps: number;
  totalFees: number;
  totalTonnage: number;
  uptime: number;
  sensors: number;
  batchSize: number;
  ticksPerSec: number;
  feesByMethod: { mint: number; transfer: number; buy: number };
  mode: 'legacy' | 'turbo';
  utxoPool?: UtxoPoolStats;
  networkHealth?: NetworkHealthData;
  engine?: EngineStats;
  budget?: BudgetStats;
  masterTx?: MasterTxStats;
}

export default function MonitorPage() {
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<OracleStats | null>(null);
  const [networkHealth, setNetworkHealth] = useState<NetworkHealthData | null>(null);
  const [utxoPool, setUtxoPool] = useState<UtxoPoolStats | null>(null);
  const [spsData, setSpsData] = useState<SpsDataPoint[]>([]);
  const [engineStats, setEngineStats] = useState<EngineStats | null>(null);
  const [budgetStats, setBudgetStats] = useState<BudgetStats | null>(null);
  const [laneData, setLaneData] = useState<LaneData[] | null>(null);
  const [laneCount, setLaneCount] = useState(0);

  // Buffers (10 FPS pattern)
  const statsRef = useRef<OracleStats | null>(null);
  const networkRef = useRef<NetworkHealthData | null>(null);
  const poolRef = useRef<UtxoPoolStats | null>(null);
  const spsRingRef = useRef<SpsDataPoint[]>([]);
  const engineRef = useRef<EngineStats | null>(null);
  const budgetRef = useRef<BudgetStats | null>(null);
  const laneRef = useRef<LaneData[] | null>(null);

  // Flush buffers cada 100ms
  useEffect(() => {
    const interval = setInterval(() => {
      if (statsRef.current) {
        setStats(statsRef.current);
      }
      if (networkRef.current) {
        setNetworkHealth(networkRef.current);
      }
      if (poolRef.current) {
        setUtxoPool(poolRef.current);
      }
      if (spsRingRef.current.length > 0) {
        setSpsData([...spsRingRef.current]);
      }
      if (engineRef.current) {
        setEngineStats(engineRef.current);
      }
      if (budgetRef.current) {
        setBudgetStats(budgetRef.current);
      }
      if (laneRef.current) {
        setLaneData(laneRef.current);
      }
    }, RENDER_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  // WebSocket connection
  const connectWs = useCallback(() => {
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => setConnected(true);
    ws.onclose = () => {
      setConnected(false);
      setTimeout(connectWs, 3000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
          case 'stats':
            statsRef.current = msg.data;
            if (msg.data.networkHealth) {
              networkRef.current = msg.data.networkHealth;
            }
            if (msg.data.utxoPool) {
              poolRef.current = msg.data.utxoPool;
            }
            if (msg.data.engine) {
              engineRef.current = msg.data.engine;
            }
            if (msg.data.budget) {
              budgetRef.current = msg.data.budget;
            }
            break;

          case 'network':
            networkRef.current = msg.data;
            break;

          case 'pool':
            poolRef.current = msg.data;
            if (msg.data.lanes) {
              laneRef.current = msg.data.lanes;
              setLaneCount(msg.data.laneCount || msg.data.lanes.length);
            }
            break;

          case 'lanes':
            laneRef.current = msg.data.lanes;
            setLaneCount(msg.data.laneCount || msg.data.lanes?.length || 0);
            break;

          case 'engine':
            engineRef.current = msg.data;
            break;

          case 'budget':
            budgetRef.current = msg.data;
            break;

          case 'sps': {
            const point: SpsDataPoint = {
              t: msg.data.timestamp,
              sps: msg.data.sps,
              tps: statsRef.current?.currentTps ?? 0,
            };
            spsRingRef.current.push(point);
            // Trim ring buffer
            const cutoff = Date.now() - 60_000;
            spsRingRef.current = spsRingRef.current.filter((p) => p.t > cutoff);
            if (spsRingRef.current.length > SPS_BUFFER_SIZE) {
              spsRingRef.current = spsRingRef.current.slice(-SPS_BUFFER_SIZE);
            }
            break;
          }
        }
      } catch {
        // Ignore parse errors
      }
    };

    return ws;
  }, []);

  useEffect(() => {
    const ws = connectWs();
    return () => ws.close();
  }, [connectWs]);

  const successRate = stats
    ? ((stats.successTx / Math.max(1, stats.totalTx)) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Network Monitor</h1>
          <p className="text-sm text-gray-400 mt-1">
            Carbon-Flow {stats?.mode === 'turbo' ? 'Turbo Engine' : 'Legacy Mode'}
            {stats ? ` — ${stats.sensors} sensores, ${stats.batchSize} TX/tick` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-sm text-gray-400">
            {connected ? 'En vivo' : 'Desconectado'}
          </span>
        </div>
      </div>

      {/* NetworkHealth Cards */}
      <div className="mb-6">
        <NetworkHealth data={networkHealth} connected={connected} />
      </div>

      {/* SPS Chart */}
      <div className="mb-6">
        <SpsChart data={spsData} title="Velocidad de Ingresos (SPS — Satoshis Per Second)" />
      </div>

      {/* Engine + Budget Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Engine Type Indicator */}
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
              Crypto Engine
            </h3>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              engineStats?.engine === 'zig'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                : 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
            }`}>
              {engineStats?.engine === 'zig' ? 'ZIG TURBO' : 'NODE.JS'}
            </span>
          </div>
          {engineStats ? (
            <div className="space-y-3">
              <MetricRow
                label="Zig Disponible"
                value={engineStats.zigAvailable ? 'SI' : 'NO'}
                color={engineStats.zigAvailable ? 'text-emerald-400' : 'text-yellow-400'}
              />
              <MetricRow label="Ops Totales" value={engineStats.totalOps.toLocaleString()} />
              <MetricRow label="Zig Ops" value={engineStats.zigOps.toLocaleString()} color="text-emerald-400" />
              <MetricRow label="Node Ops" value={engineStats.nodeOps.toLocaleString()} color="text-blue-400" />
              <MetricRow
                label="CPU Savings"
                value={`${engineStats.cpuSavingsPct}%`}
                color={engineStats.cpuSavingsPct > 0 ? 'text-emerald-400' : 'text-gray-400'}
              />
              <MetricRow
                label="Speedup"
                value={`${engineStats.speedupFactor}x`}
                color={engineStats.speedupFactor > 1 ? 'text-emerald-400' : 'text-gray-400'}
              />
              {engineStats.zigAvgNs > 0 && (
                <MetricRow label="Zig Avg" value={`${(engineStats.zigAvgNs / 1000).toFixed(1)} us`} color="text-emerald-400" />
              )}
              <MetricRow label="Node Avg" value={`${(engineStats.nodeAvgNs / 1000).toFixed(1)} us`} color="text-blue-400" />

              {/* CPU Savings Bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>CPU Savings vs Node.js</span>
                  <span>{engineStats.cpuSavingsPct}%</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-carbon-dark to-carbon transition-all duration-500"
                    style={{ width: `${Math.min(100, engineStats.cpuSavingsPct)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Esperando datos del engine...</p>
          )}
        </div>

        {/* Budget Control */}
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
              SmartBudget
            </h3>
            {budgetStats && (
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                budgetStats.limits.killSwitchActive
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                  : budgetStats.mode === 'marketing'
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              }`}>
                {budgetStats.limits.killSwitchActive ? 'KILL-SWITCH' : budgetStats.mode.toUpperCase()}
              </span>
            )}
          </div>
          {budgetStats ? (
            <div className="space-y-3">
              <MetricRow
                label="Balance Wallet"
                value={`${budgetStats.walletBalanceBsv.toFixed(4)} BSV`}
                color={budgetStats.walletBalanceBsv < 55 ? 'text-red-400' : 'text-emerald-400'}
              />
              <MetricRow
                label="Gastado Total"
                value={`${(budgetStats.spending.totalSpentSats / 100_000_000).toFixed(6)} BSV`}
              />
              <MetricRow
                label="Presupuesto Restante"
                value={`${budgetStats.limits.totalRemainingBsv.toFixed(2)} BSV`}
                color={budgetStats.limits.totalRemainingBsv < 10 ? 'text-yellow-400' : 'text-emerald-400'}
              />
              <MetricRow
                label="Dias Restantes"
                value={budgetStats.limits.estimatedDaysRemaining.toString()}
                color={budgetStats.limits.estimatedDaysRemaining < 30 ? 'text-yellow-400' : 'text-emerald-400'}
              />
              <MetricRow label="Costo/TX" value={`${budgetStats.costPerTxSats} sats`} />
              <MetricRow label="Costo/MasterTX" value={`${budgetStats.costPerMasterTxSats} sats`} />
              <MetricRow
                label="Ahorro vs Individual"
                value={`${budgetStats.savingsVsIndividualPct}%`}
                color={budgetStats.savingsVsIndividualPct > 0 ? 'text-emerald-400' : 'text-gray-400'}
              />

              {/* Budget Usage Bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Budget Used</span>
                  <span>
                    {((budgetStats.spending.totalSpentSats / (100 * 100_000_000)) * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-600 to-purple-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, (budgetStats.spending.totalSpentSats / (100 * 100_000_000)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Esperando datos del presupuesto...</p>
          )}
        </div>
      </div>

      {/* Lane Health Grid */}
      {(laneData && laneData.length > 0) && (
        <div className="mb-6">
          <LaneHealth lanes={laneData} totalLanes={laneCount || laneData.length} />
        </div>
      )}

      {/* Bottom Grid: Stats + UTXO Pool + Fee Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Metricas Globales */}
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
            Metricas Globales
          </h3>
          <div className="space-y-3">
            <MetricRow label="TX Totales" value={stats?.totalTx.toLocaleString() ?? '0'} />
            <MetricRow label="TX Exitosas" value={stats?.successTx.toLocaleString() ?? '0'} />
            <MetricRow label="Tasa Exito" value={`${successRate}%`} color={Number(successRate) > 98 ? 'text-emerald-400' : 'text-yellow-400'} />
            <MetricRow label="TPS Promedio" value={stats?.avgTps.toString() ?? '0'} />
            <MetricRow label="TPS Pico" value={stats?.peakTps.toString() ?? '0'} color="text-emerald-400" />
            <MetricRow label="Fees Totales" value={`${(stats?.totalFees ?? 0).toLocaleString()} sats`} />
            <MetricRow label="CO2 Compensado" value={`${stats?.totalTonnage.toFixed(2) ?? '0'} ton`} color="text-emerald-400" />
            <MetricRow label="Uptime" value={`${stats?.uptime ?? 0}s`} />
          </div>
        </div>

        {/* UTXO Pool */}
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
            UTXO Pool
          </h3>
          {utxoPool ? (
            <div className="space-y-3">
              <MetricRow label="Total en Pool" value={utxoPool.total.toLocaleString()} />
              <MetricRow
                label="Disponibles"
                value={utxoPool.available.toLocaleString()}
                color={utxoPool.available < utxoPool.lowWatermark ? 'text-red-400' : 'text-emerald-400'}
              />
              <MetricRow label="Bloqueados" value={utxoPool.locked.toLocaleString()} color="text-yellow-400" />
              <MetricRow label="Gastados" value={utxoPool.spent.toLocaleString()} color="text-gray-500" />
              <MetricRow label="Fan-outs" value={utxoPool.fanOutCount.toString()} />
              <MetricRow label="Reciclados" value={utxoPool.recycled.toLocaleString()} />
              <MetricRow label="Umbral Min" value={utxoPool.lowWatermark.toString()} />

              {/* Barra de nivel del pool */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Pool Level</span>
                  <span>{Math.round((utxoPool.available / Math.max(1, utxoPool.total)) * 100)}%</span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      utxoPool.available < utxoPool.lowWatermark ? 'bg-red-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (utxoPool.available / Math.max(1, utxoPool.total)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Pool no activo (modo legacy)</p>
          )}
        </div>

        {/* Fee Breakdown */}
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
            Desglose de Comisiones
          </h3>
          {stats ? (
            <div className="space-y-4">
              <FeeBar
                label="Mint (1%)"
                value={stats.feesByMethod.mint}
                total={stats.totalFees}
                color="bg-emerald-500"
              />
              <FeeBar
                label="Transfer (0.5%)"
                value={stats.feesByMethod.transfer}
                total={stats.totalFees}
                color="bg-blue-500"
              />
              <FeeBar
                label="Buy (1%)"
                value={stats.feesByMethod.buy}
                total={stats.totalFees}
                color="bg-purple-500"
              />

              <div className="pt-3 border-t border-gray-700">
                <MetricRow
                  label="Total Fees"
                  value={`${stats.totalFees.toLocaleString()} sats`}
                  color="text-emerald-400"
                />
                <MetricRow
                  label="BSV equiv."
                  value={`${(stats.totalFees / 100_000_000).toFixed(8)} BSV`}
                  color="text-gray-400"
                />
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Esperando datos...</p>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Sub-componentes ---

function MetricRow({
  label,
  value,
  color = 'text-white',
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-400">{label}</span>
      <span className={`text-sm font-mono font-medium ${color}`}>{value}</span>
    </div>
  );
}

function FeeBar({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-gray-300">
          {value.toLocaleString()} sats ({pct.toFixed(1)}%)
        </span>
      </div>
      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
