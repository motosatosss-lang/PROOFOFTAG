'use client';

/**
 * TxFeed v2: Panel lateral de transacciones en tiempo real.
 * Filas grandes con sensor, TXID, CO2, tonnage, fee, timestamp.
 * Click en TX dispara highlight en mapa + Merkle tree.
 */

export interface FeedTx {
  txid: string;
  sensorId: string;
  city: string;
  co2_ppm: number;
  tonnage: number;
  fee: number;
  timestamp: number;
  merkleRoot?: string;
}

interface TxFeedProps {
  transactions: FeedTx[];
  selectedTxid?: string | null;
  onTxClick?: (txid: string) => void;
  connected: boolean;
}

function truncTxid(txid: string): string {
  if (!txid || txid.length < 14) return txid || '---';
  return `${txid.slice(0, 8)}...${txid.slice(-6)}`;
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 2) return 'ahora';
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  return `${Math.floor(diff / 3600)}h`;
}

// Sensor color by index for visual variety
const SENSOR_COLORS = [
  'bg-emerald-500', 'bg-cyan-500', 'bg-blue-500', 'bg-violet-500', 'bg-amber-500',
  'bg-rose-500', 'bg-teal-500', 'bg-indigo-500', 'bg-lime-500', 'bg-pink-500',
];

function sensorColor(sensorId: string): string {
  let hash = 0;
  for (let i = 0; i < sensorId.length; i++) {
    hash = ((hash << 5) - hash) + sensorId.charCodeAt(i);
  }
  return SENSOR_COLORS[Math.abs(hash) % SENSOR_COLORS.length];
}

export default function TxFeed({ transactions, selectedTxid, onTxClick, connected }: TxFeedProps) {
  return (
    <div className="bg-gray-900/50 rounded-xl border border-gray-700/50 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-200">Transacciones</h3>
          <span className="text-[10px] bg-carbon/10 text-carbon px-2 py-0.5 rounded-full font-bold">
            {transactions.length}
          </span>
        </div>
        <div className={`flex items-center gap-1.5 text-[10px] font-medium ${connected ? 'text-carbon' : 'text-gray-600'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-carbon animate-pulse' : 'bg-gray-600'}`} />
          {connected ? 'LIVE' : 'OFF'}
        </div>
      </div>

      {/* TX list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 text-xs p-4 gap-2">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-700">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
              <polyline points="13 2 13 9 20 9" />
            </svg>
            {connected ? 'Esperando transacciones...' : 'Motor apagado'}
          </div>
        ) : (
          transactions.map((tx, i) => {
            const isSelected = selectedTxid === tx.txid;
            const isFirst = i === 0;

            return (
              <div
                key={tx.txid + '-' + i}
                onClick={() => onTxClick?.(tx.txid)}
                className={`
                  px-4 py-2.5 cursor-pointer transition-all duration-150
                  border-b border-gray-800/40
                  ${isSelected
                    ? 'bg-carbon/15 border-l-2 border-l-carbon'
                    : isFirst
                      ? 'bg-emerald-900/10 hover:bg-gray-800/60'
                      : 'hover:bg-gray-800/40'
                  }
                `}
              >
                {/* Row 1: sensor dot + city + txid + time */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                      isFirst ? 'bg-carbon shadow-md shadow-carbon/40' : sensorColor(tx.sensorId)
                    }`} />
                    <span className="text-sm font-semibold text-gray-200 truncate">
                      {tx.city}
                    </span>
                    <span className="text-[11px] font-mono text-gray-500 truncate">
                      {truncTxid(tx.txid)}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-600 flex-shrink-0 ml-2 tabular-nums">
                    {timeAgo(tx.timestamp)}
                  </span>
                </div>

                {/* Row 2: CO2 + fee + tonnage */}
                <div className="flex items-center justify-between mt-1.5 ml-[18px]">
                  <div className="flex items-center gap-3 text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <span className="text-gray-600">CO2</span>
                      <span className="font-mono">{tx.co2_ppm}</span>
                      <span className="text-gray-600 text-[9px]">ppm</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="text-gray-600">Fee</span>
                      <span className="font-mono text-amber-400/70">{tx.fee}</span>
                      <span className="text-gray-600 text-[9px]">sat</span>
                    </span>
                  </div>
                  <span className="text-xs font-bold text-carbon tabular-nums">
                    +{tx.tonnage.toFixed(3)} t
                  </span>
                </div>

                {/* Merkle root if present */}
                {tx.merkleRoot && isSelected && (
                  <div className="mt-1 ml-[18px] text-[9px] font-mono text-gray-600 truncate">
                    Merkle: {tx.merkleRoot.slice(0, 16)}...{tx.merkleRoot.slice(-8)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer: total stats */}
      {transactions.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-800 flex items-center justify-between text-[10px] text-gray-500 flex-shrink-0 bg-gray-900/30">
          <span>
            Total CO2: <strong className="text-carbon">{transactions.reduce((s, t) => s + t.tonnage, 0).toFixed(2)} t</strong>
          </span>
          <span>
            Fees: <strong className="text-amber-400/70">{transactions.reduce((s, t) => s + t.fee, 0).toLocaleString()} sat</strong>
          </span>
        </div>
      )}
    </div>
  );
}
