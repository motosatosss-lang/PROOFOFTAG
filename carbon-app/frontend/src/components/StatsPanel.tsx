'use client';

/**
 * StatsPanel: Panel consolidado de metricas de red y balance.
 * Diseño compacto para Bento Grid — muestra TPS, balance, fees, CO2 en cards.
 */

export interface NetworkStats {
  tps: number;
  peakTps: number;
  totalTx: number;
  successRate: number;
  totalFees: number;
  totalCo2: number;
  balance: number;
  utxoCount: number;
  uptime: number;
  avgLatencyMs: number;
}

interface StatsPanelProps {
  stats: NetworkStats | null;
  connected: boolean;
}

function MiniCard({
  label,
  value,
  sub,
  color = 'text-gray-200',
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="bg-gray-800/60 rounded-lg p-3 border border-gray-700/30">
      <p className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-lg font-bold mt-0.5 ${color}`}>{value}</p>
      {sub && <p className="text-[10px] text-gray-600 mt-0.5">{sub}</p>}
    </div>
  );
}

function formatBsv(sats: number): string {
  return (sats / 100_000_000).toFixed(4);
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function StatsPanel({ stats, connected }: StatsPanelProps) {
  if (!stats) {
    return (
      <div className="bg-gray-900/50 rounded-xl border border-gray-700/50 p-4 h-full">
        <div className="flex items-center gap-2 mb-4">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-carbon' : 'bg-gray-600'}`} />
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Red</h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {['TPS', 'Balance', 'Fees', 'CO2'].map((l) => (
            <MiniCard key={l} label={l} value="—" color="text-gray-600" />
          ))}
        </div>
      </div>
    );
  }

  const tpsColor = stats.tps >= 50
    ? 'text-carbon'
    : stats.tps >= 20
      ? 'text-yellow-400'
      : stats.tps > 0
        ? 'text-orange-400'
        : 'text-gray-500';

  const rateColor = stats.successRate >= 98
    ? 'text-carbon'
    : stats.successRate >= 90
      ? 'text-yellow-400'
      : 'text-red-400';

  return (
    <div className="bg-gray-900/50 rounded-xl border border-gray-700/50 p-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-carbon animate-pulse' : 'bg-gray-600'}`} />
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Red</h3>
        </div>
        <span className="text-[10px] font-mono text-gray-600">
          {formatUptime(stats.uptime)}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2 flex-1">
        <MiniCard
          label="TPS"
          value={stats.tps.toString()}
          sub={`peak: ${stats.peakTps}`}
          color={tpsColor}
        />
        <MiniCard
          label="Balance"
          value={`${formatBsv(stats.balance)} BSV`}
          sub={`${stats.utxoCount} UTXOs`}
          color="text-blue-400"
        />
        <MiniCard
          label="Fees"
          value={`${stats.totalFees.toLocaleString()} sat`}
          sub={`${stats.totalTx.toLocaleString()} TXs`}
          color="text-amber-400"
        />
        <MiniCard
          label="CO2 Certificado"
          value={`${stats.totalCo2.toFixed(1)} t`}
          sub={`${stats.successRate.toFixed(1)}% exito`}
          color={rateColor}
        />
      </div>

      {/* Latency bar */}
      <div className="mt-3 pt-2 border-t border-gray-800">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-gray-600">Latencia ARC</span>
          <span className={`font-mono ${stats.avgLatencyMs < 500 ? 'text-carbon' : 'text-yellow-400'}`}>
            {stats.avgLatencyMs}ms
          </span>
        </div>
        <div className="mt-1 h-1 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, (stats.avgLatencyMs / 2000) * 100)}%`,
              background: stats.avgLatencyMs < 500 ? '#10B981' : stats.avgLatencyMs < 1000 ? '#F59E0B' : '#EF4444',
            }}
          />
        </div>
      </div>
    </div>
  );
}
