'use client';

/**
 * NetworkHealth: 4 cards de alta densidad con metricas de red en tiempo real.
 * - TPS actual (color-coded por rendimiento)
 * - Latencia de nodo (ms)
 * - Sats/byte promedio
 * - UTXO Pool size (warning cuando < 20%)
 */

interface NetworkHealthData {
  currentTps: number;
  nodeLatencyMs: number;
  avgSatPerByte: number;
  utxoPoolSize: number;
  workerCount: number;
  tickIntervalMs: number;
  poolTarget?: number;
  laneCount?: number;
}

interface NetworkHealthProps {
  data: NetworkHealthData | null;
  connected: boolean;
}

function HealthCard({
  label,
  value,
  unit,
  color,
  warning,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  warning?: boolean;
}) {
  return (
    <div className={`
      bg-gray-800 rounded-xl p-4 border
      ${warning ? 'border-red-500/50 shadow-red-500/10 shadow-lg' : 'border-gray-700'}
    `}>
      <p className="text-xs text-gray-400 uppercase tracking-wider">{label}</p>
      <div className="mt-2 flex items-baseline gap-1">
        <span className={`text-3xl font-bold ${color}`}>{value}</span>
        <span className="text-sm text-gray-500">{unit}</span>
      </div>
      {warning && (
        <p className="text-xs text-red-400 mt-1">Pool bajo - Fan-out activo</p>
      )}
    </div>
  );
}

export default function NetworkHealth({ data, connected }: NetworkHealthProps) {
  if (!data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {['TPS Actual', 'Latencia Nodo', 'Avg Sats/Byte', 'UTXO Pool'].map((label) => (
          <HealthCard
            key={label}
            label={label}
            value="N/A"
            unit=""
            color="text-gray-500"
          />
        ))}
      </div>
    );
  }

  // Color de TPS basado en rendimiento
  const tpsColor = data.currentTps >= 900
    ? 'text-emerald-400'
    : data.currentTps >= 500
      ? 'text-yellow-400'
      : data.currentTps >= 100
        ? 'text-orange-400'
        : 'text-gray-400';

  // Color de latencia
  const latColor = data.nodeLatencyMs <= 20
    ? 'text-emerald-400'
    : data.nodeLatencyMs <= 50
      ? 'text-yellow-400'
      : 'text-red-400';

  // UTXO pool warning — dynamic based on pool target
  const poolTarget = data.poolTarget || (data.workerCount > 0 ? 500 : 50);
  const poolThreshold = Math.floor(poolTarget * 0.2);
  const poolWarning = data.utxoPoolSize < poolThreshold;
  const poolColor = poolWarning ? 'text-red-400' : 'text-emerald-400';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <HealthCard
        label="TPS Actual"
        value={data.currentTps.toLocaleString()}
        unit="tx/s"
        color={tpsColor}
      />
      <HealthCard
        label="Latencia Nodo"
        value={data.nodeLatencyMs.toString()}
        unit="ms"
        color={latColor}
      />
      <HealthCard
        label="Avg Sats/Byte"
        value={data.avgSatPerByte.toFixed(2)}
        unit="sat/B"
        color="text-blue-400"
      />
      <HealthCard
        label={data.laneCount ? `UTXO Pool (${data.laneCount} lanes)` : 'UTXO Pool'}
        value={data.utxoPoolSize.toLocaleString()}
        unit={`/ ${poolTarget.toLocaleString()}`}
        color={poolColor}
        warning={poolWarning}
      />
    </div>
  );
}
