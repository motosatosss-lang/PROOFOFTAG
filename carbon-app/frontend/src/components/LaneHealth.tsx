'use client';

/**
 * LaneHealth: Visualizacion de salud de N carriles UTXO en tiempo real.
 *
 * Muestra una cuadricula de micro-barras donde cada celda es un lane.
 * Color-coded: emerald (>50%), yellow (20-50%), red (<20%).
 * Alerta global si algun lane baja del 20%.
 */

export interface LaneData {
  lane: number;
  available: number;
  depth: number;
  depthPct: number;
  healthy: boolean;
}

interface LaneHealthProps {
  lanes: LaneData[] | null;
  totalLanes: number;
}

function getLaneColor(pct: number): string {
  if (pct >= 50) return 'bg-emerald-500';
  if (pct >= 20) return 'bg-yellow-500';
  return 'bg-red-500';
}

function getLaneTextColor(pct: number): string {
  if (pct >= 50) return 'text-emerald-400';
  if (pct >= 20) return 'text-yellow-400';
  return 'text-red-400';
}

export default function LaneHealth({ lanes, totalLanes }: LaneHealthProps) {
  if (!lanes || lanes.length === 0) {
    return (
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
          Lane Health ({totalLanes} carriles)
        </h3>
        <p className="text-gray-500 text-sm">Esperando datos de lanes...</p>
      </div>
    );
  }

  const unhealthyCount = lanes.filter((l) => !l.healthy).length;
  const totalAvailable = lanes.reduce((s, l) => s + l.available, 0);
  const totalDepth = lanes.reduce((s, l) => s + l.depth, 0);
  const globalPct = totalDepth > 0 ? Math.round((totalAvailable / totalDepth) * 100) : 0;
  const minPct = Math.min(...lanes.map((l) => l.depthPct));
  const maxPct = Math.max(...lanes.map((l) => l.depthPct));

  // Grid columns: auto-adapt based on lane count
  const gridCols = totalLanes <= 10
    ? 'grid-cols-5'
    : totalLanes <= 25
      ? 'grid-cols-5 sm:grid-cols-10'
      : totalLanes <= 50
        ? 'grid-cols-10 sm:grid-cols-10 lg:grid-cols-25'
        : 'grid-cols-10 sm:grid-cols-15 lg:grid-cols-25';

  return (
    <div className={`bg-gray-800 rounded-xl p-5 border ${
      unhealthyCount > 0 ? 'border-red-500/50 shadow-red-500/10 shadow-lg' : 'border-gray-700'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
          Lane Health ({lanes.length} carriles)
        </h3>
        {unhealthyCount > 0 && (
          <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/40">
            {unhealthyCount} CRITICAL
          </span>
        )}
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-4 gap-3 mb-4 text-center">
        <div>
          <p className="text-xs text-gray-500">Global</p>
          <p className={`text-lg font-bold ${getLaneTextColor(globalPct)}`}>{globalPct}%</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Min Lane</p>
          <p className={`text-lg font-bold ${getLaneTextColor(minPct)}`}>{minPct}%</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Max Lane</p>
          <p className={`text-lg font-bold ${getLaneTextColor(maxPct)}`}>{maxPct}%</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">UTXOs</p>
          <p className="text-lg font-bold text-white">{totalAvailable.toLocaleString()}</p>
        </div>
      </div>

      {/* Lane grid */}
      <div className={`grid ${gridCols} gap-1`}>
        {lanes.map((lane) => (
          <div
            key={lane.lane}
            className="relative group"
            title={`Lane ${lane.lane}: ${lane.available}/${lane.depth} (${lane.depthPct}%)`}
          >
            {/* Micro bar */}
            <div className="h-6 bg-gray-700 rounded-sm overflow-hidden">
              <div
                className={`h-full rounded-sm transition-all duration-300 ${getLaneColor(lane.depthPct)}`}
                style={{ width: `${Math.max(4, lane.depthPct)}%` }}
              />
            </div>
            {/* Lane number */}
            <p className="text-[8px] text-gray-600 text-center mt-0.5">{lane.lane}</p>

            {/* Tooltip on hover */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10">
              <div className="bg-gray-900 border border-gray-600 rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                <span className="text-gray-400">Lane {lane.lane}:</span>{' '}
                <span className={getLaneTextColor(lane.depthPct)}>
                  {lane.available}/{lane.depth} ({lane.depthPct}%)
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alert banner */}
      {unhealthyCount > 0 && (
        <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
          <p className="text-xs text-red-400">
            {unhealthyCount} lane{unhealthyCount > 1 ? 's' : ''} por debajo del 20% —
            {' '}fan-out recomendado para rebalancear carriles agotados.
          </p>
        </div>
      )}
    </div>
  );
}
