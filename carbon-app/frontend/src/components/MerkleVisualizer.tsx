'use client';

import { useMemo } from 'react';

/**
 * MerkleVisualizer: Visualizacion interactiva del arbol Merkle.
 * Muestra la construccion del arbol desde hojas (TXs) hasta la raiz.
 * Soporta highlight de una rama especifica (click-to-trace).
 */

export interface MerkleLeaf {
  hash: string;
  sensorId: string;
  txid: string;
  tonnage: number;
}

export interface MerkleTreeData {
  root: string;
  leaves: MerkleLeaf[];
  levels: string[][];  // levels[0] = leaves, levels[n] = root
  timestamp: number;
}

interface MerkleVisualizerProps {
  tree: MerkleTreeData | null;
  highlightedTxid?: string | null;
  onLeafClick?: (txid: string) => void;
}

function truncHash(hash: string): string {
  if (!hash || hash.length < 12) return hash || '...';
  return `${hash.slice(0, 6)}..${hash.slice(-4)}`;
}

// Compute which nodes are in the highlight path (from leaf to root)
function computeHighlightPath(tree: MerkleTreeData, txid: string): Set<string> {
  const path = new Set<string>();
  const leafIdx = tree.leaves.findIndex((l) => l.txid === txid);
  if (leafIdx === -1) return path;

  let idx = leafIdx;
  for (let level = 0; level < tree.levels.length; level++) {
    const levelHashes = tree.levels[level];
    if (idx < levelHashes.length) {
      path.add(levelHashes[idx]);
    }
    idx = Math.floor(idx / 2);
  }
  return path;
}

function MerkleNode({
  hash,
  isHighlighted,
  isRoot,
  isLeaf,
  leaf,
  onClick,
}: {
  hash: string;
  isHighlighted: boolean;
  isRoot: boolean;
  isLeaf: boolean;
  leaf?: MerkleLeaf;
  onClick?: () => void;
}) {
  const baseClasses = 'relative px-2 py-1.5 rounded-lg text-center transition-all duration-300 cursor-pointer';

  const colorClasses = isRoot
    ? isHighlighted
      ? 'bg-carbon/30 border-2 border-carbon text-carbon shadow-lg shadow-carbon/20'
      : 'bg-carbon/10 border border-carbon/40 text-carbon'
    : isHighlighted
      ? 'bg-emerald-900/40 border border-carbon text-emerald-300 shadow-md shadow-carbon/10'
      : isLeaf
        ? 'bg-gray-800/80 border border-gray-600/50 text-gray-400 hover:border-gray-500'
        : 'bg-gray-800/50 border border-gray-700/30 text-gray-500';

  return (
    <div className={`${baseClasses} ${colorClasses}`} onClick={onClick} title={hash}>
      <span className="text-[10px] font-mono block leading-tight">
        {truncHash(hash)}
      </span>
      {isLeaf && leaf && (
        <span className="text-[9px] text-gray-500 block mt-0.5">
          {leaf.sensorId.replace('SENSOR-CO2-', 'S')}
        </span>
      )}
      {isRoot && (
        <span className="text-[9px] text-carbon/70 block mt-0.5 font-semibold uppercase tracking-wider">
          Root
        </span>
      )}
    </div>
  );
}

export default function MerkleVisualizer({ tree, highlightedTxid, onLeafClick }: MerkleVisualizerProps) {
  const highlightPath = useMemo(() => {
    if (!tree || !highlightedTxid) return new Set<string>();
    return computeHighlightPath(tree, highlightedTxid);
  }, [tree, highlightedTxid]);

  if (!tree || tree.levels.length === 0) {
    return (
      <div className="bg-gray-900/50 rounded-xl border border-gray-700/50 p-6 h-full flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-carbon/50" />
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
            Merkle Tree
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
          Esperando batch...
        </div>
      </div>
    );
  }

  // Render levels from root (top) to leaves (bottom)
  const reversedLevels = [...tree.levels].reverse();

  return (
    <div className="bg-gray-900/50 rounded-xl border border-gray-700/50 p-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-carbon animate-pulse" />
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
            Merkle Tree
          </h3>
        </div>
        <span className="text-[10px] text-gray-600 font-mono">
          {tree.leaves.length} hojas
        </span>
      </div>

      {/* Tree visualization */}
      <div className="flex-1 overflow-auto flex flex-col gap-2 justify-center">
        {reversedLevels.map((level, levelIdx) => {
          const isRootLevel = levelIdx === 0;
          const isLeafLevel = levelIdx === reversedLevels.length - 1;

          return (
            <div key={levelIdx} className="flex items-center justify-center gap-1 relative">
              {/* Connection lines (SVG) */}
              {!isRootLevel && (
                <div className="absolute -top-2 left-0 right-0 flex justify-center pointer-events-none">
                  {/* Lines rendered via CSS borders for simplicity */}
                </div>
              )}

              {level.map((hash, nodeIdx) => {
                const isHighlighted = highlightPath.has(hash);
                const leaf = isLeafLevel ? tree.leaves[nodeIdx] : undefined;

                return (
                  <MerkleNode
                    key={`${levelIdx}-${nodeIdx}`}
                    hash={hash}
                    isHighlighted={isHighlighted}
                    isRoot={isRootLevel && level.length === 1}
                    isLeaf={isLeafLevel}
                    leaf={leaf}
                    onClick={isLeafLevel && leaf ? () => onLeafClick?.(leaf.txid) : undefined}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Root hash footer */}
      <div className="mt-2 pt-2 border-t border-gray-800">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-gray-600">MerkleRoot</span>
          <span className="text-[10px] font-mono text-carbon/80">
            {truncHash(tree.root)}
          </span>
        </div>
      </div>
    </div>
  );
}
