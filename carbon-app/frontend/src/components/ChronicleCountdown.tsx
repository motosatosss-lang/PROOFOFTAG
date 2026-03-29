'use client';

/**
 * ChronicleCountdown: Countdown to Chronicle activation on BSV MainNet (block 943,816).
 * Fetches current block height from WoC every 60s and displays progress.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_TARGET_BLOCK = 943816;
const POLL_INTERVAL_MS = 60_000;
const AVG_BLOCK_TIME_MIN = 10;
const WOC_MAINNET_HEIGHT_URL = 'https://api.whatsonchain.com/v1/bsv/main/block/height';

interface ChronicleCountdownProps {
  targetBlock?: number;
  onActivated?: () => void;
  compact?: boolean;
}

interface CountdownState {
  currentBlock: number | null;
  loading: boolean;
  error: boolean;
  activated: boolean;
}

function formatEta(blocksRemaining: number): string {
  const totalMinutes = blocksRemaining * AVG_BLOCK_TIME_MIN;
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `~${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `~${hours}h ${minutes}m`;
  }
  return `~${minutes}m`;
}

function formatNumber(n: number): string {
  return n.toLocaleString();
}

export default function ChronicleCountdown({
  targetBlock = DEFAULT_TARGET_BLOCK,
  onActivated,
  compact = false,
}: ChronicleCountdownProps) {
  const [state, setState] = useState<CountdownState>({
    currentBlock: null,
    loading: true,
    error: false,
    activated: false,
  });
  const activatedRef = useRef(false);

  const fetchBlockHeight = useCallback(async () => {
    try {
      const res = await fetch(WOC_MAINNET_HEIGHT_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const height = await res.json();
      const blockNum = typeof height === 'number' ? height : parseInt(height, 10);

      if (isNaN(blockNum)) throw new Error('Invalid block height');

      const isActive = blockNum >= targetBlock;

      setState({
        currentBlock: blockNum,
        loading: false,
        error: false,
        activated: isActive,
      });

      if (isActive && !activatedRef.current) {
        activatedRef.current = true;
        onActivated?.();
      }
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: true,
      }));
    }
  }, [targetBlock, onActivated]);

  useEffect(() => {
    fetchBlockHeight();
    const interval = setInterval(fetchBlockHeight, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchBlockHeight]);

  const { currentBlock, loading, error, activated } = state;
  const blocksRemaining = currentBlock !== null
    ? Math.max(0, targetBlock - currentBlock)
    : null;
  const progress = currentBlock !== null
    ? Math.min(100, (currentBlock / targetBlock) * 100)
    : 0;

  // --- Compact mode (sidebar widget) ---
  if (compact) {
    return (
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-400 uppercase tracking-wider">
            Chronicle
          </p>
          {activated ? (
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Active
            </span>
          ) : (
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
              Pending
            </span>
          )}
        </div>

        {activated ? (
          <p className="text-sm font-bold text-emerald-400">
            Chronicle is live
          </p>
        ) : (
          <>
            <p className="text-lg font-bold text-white animate-pulse">
              {loading || error
                ? 'Checking...'
                : blocksRemaining !== null
                  ? `${formatNumber(blocksRemaining)} blocks`
                  : 'Checking...'}
            </p>
            {blocksRemaining !== null && (
              <p className="text-[10px] text-gray-500 mt-0.5">
                {formatEta(blocksRemaining)}
              </p>
            )}
          </>
        )}

        {/* Thin progress bar */}
        <div className="mt-2 h-1 w-full bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: `${progress}%`,
              background: activated
                ? '#10B981'
                : `linear-gradient(90deg, #F59E0B 0%, #10B981 100%)`,
            }}
          />
        </div>
      </div>
    );
  }

  // --- Full mode ---
  return (
    <div className={`
      bg-gray-800 rounded-xl border
      ${activated ? 'border-emerald-500/50 shadow-emerald-500/10 shadow-lg' : 'border-gray-700'}
      p-6
    `}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Chronicle Countdown
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            BSV MainNet Opcode Activation
          </p>
        </div>
        {activated ? (
          <span className="px-3 py-1 text-xs font-bold uppercase rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse">
            Active
          </span>
        ) : (
          <span className="px-3 py-1 text-xs font-bold uppercase rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
            Pending
          </span>
        )}
      </div>

      {/* Celebration state */}
      {activated && (
        <div className="text-center py-6 mb-4">
          <p className="text-3xl md:text-4xl font-black text-emerald-400 animate-pulse">
            CHRONICLE IS LIVE
          </p>
          <p className="text-sm text-gray-400 mt-2">
            New opcodes are now available on BSV MainNet
          </p>
        </div>
      )}

      {/* Metrics grid */}
      <div className={`grid ${activated ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'} gap-4`}>
        {/* Current block */}
        <div className="bg-gray-900/60 rounded-lg p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider">
            Current Block
          </p>
          <p className={`
            text-2xl font-bold mt-1
            ${loading || error ? 'text-gray-500' : 'text-white animate-pulse'}
          `}>
            {loading
              ? 'Checking...'
              : error
                ? 'Checking...'
                : currentBlock !== null
                  ? formatNumber(currentBlock)
                  : 'Checking...'}
          </p>
        </div>

        {/* Target block */}
        <div className="bg-gray-900/60 rounded-lg p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider">
            Target Block
          </p>
          <p className="text-2xl font-bold mt-1 text-emerald-400">
            {formatNumber(targetBlock)}
          </p>
        </div>

        {/* Blocks remaining (hidden when activated) */}
        {!activated && (
          <div className="bg-gray-900/60 rounded-lg p-4">
            <p className="text-xs text-gray-400 uppercase tracking-wider">
              Blocks Remaining
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-400 animate-pulse">
              {blocksRemaining !== null
                ? formatNumber(blocksRemaining)
                : 'Checking...'}
            </p>
          </div>
        )}

        {/* ETA (hidden when activated) */}
        {!activated && (
          <div className="bg-gray-900/60 rounded-lg p-4">
            <p className="text-xs text-gray-400 uppercase tracking-wider">
              Estimated Time
            </p>
            <p className="text-2xl font-bold mt-1 text-blue-400">
              {blocksRemaining !== null
                ? formatEta(blocksRemaining)
                : 'Checking...'}
            </p>
            <p className="text-[10px] text-gray-500 mt-0.5">
              avg {AVG_BLOCK_TIME_MIN} min/block
            </p>
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs text-gray-400">Progress</p>
          <p className="text-xs font-mono text-gray-400">
            {progress.toFixed(2)}%
          </p>
        </div>
        <div className="h-3 w-full bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: `${progress}%`,
              background: activated
                ? '#10B981'
                : `linear-gradient(90deg, #F59E0B 0%, #10B981 100%)`,
            }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-[10px] text-gray-600">
          Updates every 60s from WoC MainNet
        </p>
        {!loading && !error && currentBlock !== null && (
          <p className="text-[10px] text-gray-600 font-mono">
            #{formatNumber(currentBlock)}
          </p>
        )}
      </div>
    </div>
  );
}
