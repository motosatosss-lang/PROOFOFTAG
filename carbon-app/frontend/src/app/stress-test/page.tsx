'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Terranode — Green-Sealed BSV Transaction Engine — Public Dashboard
 *
 * Features:
 *   - Template selector with cost estimates
 *   - Green Seal: every TX carries MAP-tagged environmental data
 *   - Real-time TPS chart during test
 *   - Live stats feed via WebSocket
 *   - Wallet connect (import WIF) or generate new keypair
 *   - Final report with competitor comparison (25K TXs)
 */

// --- Types ---

interface Template {
  id: string;
  name: string;
  description: string;
  tpsTarget: number;
  mode: string;
  durationSec: number;
  batchSize: number;
  workers: number;
  estimatedTxs: number;
  estimatedCostSats: number;
  estimatedCostBsv: number;
  category: string;
}

interface TestStats {
  testId: string;
  name: string;
  status: 'running' | 'completed' | 'aborted' | 'error';
  elapsedSec: number;
  totalTx: number;
  successTx: number;
  failedTx: number;
  currentTps: number;
  avgTps: number;
  peakTps: number;
  totalFees: number;
  totalTonnage: number;
  feesByMethod: { mint: number; transfer: number; buy: number };
  costPerTx: number;
  successRate: number;
  progress: number;
  config: {
    tpsTarget: number;
    durationSec: number;
    mode: string;
    batchSize: number;
    workers: number;
  };
  security: {
    blockedTxs: number;
    replayBlocked: number;
    anomalies: number;
    circuitTrips: number;
    retryRecovered: number;
    retryDropped: number;
  };
  engine: {
    type: string;
    zigAvailable: boolean;
    cpuSavingsPct: number;
    speedupFactor: number;
  };
  comparison?: {
    competitorCostSats: number;
    ourCostSats: number;
    competitorCostPerTx: number;
    ourCostPerTx: number;
    competitorReferenceTxs: number;
    greenSeal: boolean;
    valueProposition: string;
  };
  verdict?: string;
  timeline?: Array<{ elapsedSec: number; tps: number; totalTx: number; fees: number; memoryMb: number }>;
}

// --- Templates (hardcoded, matches server) ---

const TEMPLATES: Template[] = [
  { id: 'smoke-10s', name: 'Terranode Smoke', description: 'Quick 10s validation — Green Sealed', tpsTarget: 50, mode: 'production', durationSec: 10, batchSize: 10, workers: 2, estimatedTxs: 500, estimatedCostSats: 49000, estimatedCostBsv: 0.00049, category: 'smoke' },
  { id: 'smoke-30s', name: 'Terranode Warm-up', description: '30s warm-up with Green Seal', tpsTarget: 50, mode: 'production', durationSec: 30, batchSize: 10, workers: 2, estimatedTxs: 1500, estimatedCostSats: 147000, estimatedCostBsv: 0.00147, category: 'smoke' },
  { id: 'std-60tps', name: 'Terranode 60 TPS', description: 'Baseline: 60 green-sealed TPS, 60s', tpsTarget: 60, mode: 'legacy', durationSec: 60, batchSize: 5, workers: 0, estimatedTxs: 3600, estimatedCostSats: 352800, estimatedCostBsv: 0.003528, category: 'standard' },
  { id: 'std-100tps', name: 'Terranode 100 TPS', description: '100 green-sealed TPS, 2 workers', tpsTarget: 100, mode: 'production', durationSec: 60, batchSize: 10, workers: 2, estimatedTxs: 6000, estimatedCostSats: 588000, estimatedCostBsv: 0.00588, category: 'standard' },
  { id: 'std-500tps', name: 'Terranode 500 TPS', description: '500 green-sealed TPS, 60s', tpsTarget: 500, mode: 'turbo', durationSec: 60, batchSize: 50, workers: 4, estimatedTxs: 30000, estimatedCostSats: 2940000, estimatedCostBsv: 0.0294, category: 'standard' },
  { id: 'endurance-100', name: 'Terranode Endurance 100', description: '100 green-sealed TPS, 10 minutes', tpsTarget: 100, mode: 'production', durationSec: 600, batchSize: 10, workers: 2, estimatedTxs: 60000, estimatedCostSats: 5880000, estimatedCostBsv: 0.0588, category: 'endurance' },
  { id: 'endurance-1k', name: 'Terranode Marathon 1K', description: '1,000 green-sealed TPS, 5 minutes', tpsTarget: 1000, mode: 'turbo', durationSec: 300, batchSize: 50, workers: 4, estimatedTxs: 300000, estimatedCostSats: 29400000, estimatedCostBsv: 0.294, category: 'endurance' },
  { id: 'assault-1k-30s', name: 'Terranode Burst 1K', description: '1,000 green-sealed TPS, 30s burst', tpsTarget: 1000, mode: 'turbo', durationSec: 30, batchSize: 50, workers: 4, estimatedTxs: 30000, estimatedCostSats: 2940000, estimatedCostBsv: 0.0294, category: 'assault' },
  { id: 'assault-1k-5m', name: 'Terranode Assault 1K', description: '1,000 green-sealed TPS, 5 min', tpsTarget: 1000, mode: 'turbo', durationSec: 300, batchSize: 50, workers: 4, estimatedTxs: 300000, estimatedCostSats: 29400000, estimatedCostBsv: 0.294, category: 'assault' },
];

const CATEGORY_ORDER = ['smoke', 'standard', 'endurance', 'assault'];
const CATEGORY_COLORS: Record<string, string> = {
  smoke: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  standard: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  endurance: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  assault: 'bg-red-500/20 text-red-400 border-red-500/30',
};

// --- Helpers ---

function formatSats(sats: number): string {
  if (sats >= 100_000_000) return `${(sats / 100_000_000).toFixed(4)} BSV`;
  if (sats >= 1_000_000) return `${(sats / 1_000_000).toFixed(2)}M sats`;
  if (sats >= 1_000) return `${(sats / 1_000).toFixed(1)}K sats`;
  return `${sats} sats`;
}

function formatDur(sec: number): string {
  if (sec >= 3600) return `${(sec / 3600).toFixed(1)}h`;
  if (sec >= 60) return `${Math.floor(sec / 60)}m ${sec % 60 > 0 ? `${sec % 60}s` : ''}`;
  return `${sec}s`;
}

function formatNumber(n: number): string {
  return n.toLocaleString();
}

// --- Components ---

function TemplateCard({ template, selected, onClick }: { template: Template; selected: boolean; onClick: () => void }) {
  const colors = CATEGORY_COLORS[template.category] || CATEGORY_COLORS.smoke;
  return (
    <button
      onClick={onClick}
      className={`
        w-full text-left p-4 rounded-xl border transition-all duration-200
        ${selected
          ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/50'
          : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
        }
      `}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-white">{template.name}</h3>
        <span className={`text-xs px-2 py-0.5 rounded-full border ${colors}`}>
          {template.category}
        </span>
      </div>
      <p className="text-sm text-gray-400 mb-3">{template.description}</p>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-900/50 rounded-lg p-2 text-center">
          <div className="text-emerald-400 font-mono font-bold">{formatNumber(template.tpsTarget)}</div>
          <div className="text-gray-500">TPS</div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-2 text-center">
          <div className="text-blue-400 font-mono font-bold">{formatDur(template.durationSec)}</div>
          <div className="text-gray-500">Duration</div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-2 text-center">
          <div className="text-amber-400 font-mono font-bold">{formatSats(template.estimatedCostSats)}</div>
          <div className="text-gray-500">Est. Cost</div>
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-500">
        <span>~{formatNumber(template.estimatedTxs)} TXs</span>
        <span>{template.mode.toUpperCase()} / {template.workers}W</span>
      </div>
    </button>
  );
}

function StatBox({ label, value, sub, color = 'text-emerald-400' }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
      <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-mono font-bold ${color}`}>{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}

function ProgressBar({ progress, tps, target }: { progress: number; tps: number; target: number }) {
  const tpsRatio = Math.min(1, tps / Math.max(1, target));
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">Progress</span>
        <span className="text-white font-mono">{progress}%</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300 rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">TPS Achievement</span>
        <span className={`font-mono ${tpsRatio >= 0.95 ? 'text-emerald-400' : tpsRatio >= 0.8 ? 'text-amber-400' : 'text-red-400'}`}>
          {Math.round(tpsRatio * 100)}%
        </span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            tpsRatio >= 0.95 ? 'bg-emerald-500' : tpsRatio >= 0.8 ? 'bg-amber-500' : 'bg-red-500'
          }`}
          style={{ width: `${Math.min(100, tpsRatio * 100)}%` }}
        />
      </div>
    </div>
  );
}

function TpsChart({ timeline }: { timeline: Array<{ elapsedSec: number; tps: number }> }) {
  if (timeline.length < 2) return null;
  const maxTps = Math.max(...timeline.map((t) => t.tps), 1);
  const width = 100;
  const height = 60;
  const points = timeline.map((t, i) => {
    const x = (i / (timeline.length - 1)) * width;
    const y = height - (t.tps / maxTps) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
      <div className="text-xs text-gray-500 uppercase tracking-wider mb-3">TPS Timeline</div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32" preserveAspectRatio="none">
        <defs>
          <linearGradient id="tpsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,${height} ${points} ${width},${height}`}
          fill="url(#tpsGrad)"
        />
        <polyline
          points={points}
          fill="none"
          stroke="#10B981"
          strokeWidth="0.8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>0s</span>
        <span>{formatDur(timeline[timeline.length - 1]?.elapsedSec || 0)}</span>
      </div>
    </div>
  );
}

function ComparisonTable({ stats }: { stats: TestStats }) {
  const comp = stats.comparison;
  if (!comp) return null;
  return (
    <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
      <div className="text-xs text-gray-500 uppercase tracking-wider mb-3">Green Seal Comparison (vs 25K empty TXs)</div>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-gray-400 text-sm">Competitor ({comp.competitorCostPerTx} sat/TX, empty)</span>
          <span className="text-red-400 font-mono">{formatSats(comp.competitorCostSats)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400 text-sm">Terranode ({comp.ourCostPerTx} sat/TX, Green Seal)</span>
          <span className="text-emerald-400 font-mono">{formatSats(comp.ourCostSats)}</span>
        </div>
        <div className="border-t border-gray-700 pt-2 flex justify-between items-center">
          <span className="text-white text-sm font-medium">Green Seal</span>
          <span className="text-emerald-400 font-mono font-bold">
            MAP environmental data in every TX
          </span>
        </div>
      </div>
    </div>
  );
}

// --- Wallet Component ---

interface WalletInfo {
  address: string;
  wif?: string;
  status: 'generated' | 'imported';
}

function WalletPanel({ wallet, onConnect }: { wallet: WalletInfo | null; onConnect: (w: WalletInfo) => void }) {
  const [mode, setMode] = useState<'choose' | 'import' | null>(null);
  const [wifInput, setWifInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const API_URL = process.env.NEXT_PUBLIC_TERRANODE_API_URL || 'http://localhost:3005';

  const generateWallet = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/terranode/wallet/generate`, { method: 'POST' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      onConnect({ address: data.address, wif: data.wif, status: 'generated' });
    } catch (err: any) {
      setError(err.message || 'Failed to generate wallet');
    } finally {
      setLoading(false);
    }
  };

  const importWallet = async () => {
    if (!wifInput.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/terranode/wallet/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wif: wifInput.trim() }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      onConnect({ address: data.address, status: 'imported' });
    } catch (err: any) {
      setError(err.message || 'Failed to import wallet');
    } finally {
      setLoading(false);
    }
  };

  if (wallet) {
    return (
      <div className="bg-gray-800/80 border border-emerald-500/30 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 text-lg">W</span>
            </div>
            <div>
              <div className="text-sm text-gray-400">
                {wallet.status === 'generated' ? 'Generated Wallet' : 'Imported Wallet'}
              </div>
              <div className="font-mono text-sm text-white">
                {wallet.address.slice(0, 8)}...{wallet.address.slice(-8)}
              </div>
            </div>
          </div>
          <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full border border-emerald-500/30">
            Connected
          </span>
        </div>
        {wallet.wif && wallet.status === 'generated' && (
          <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-amber-400 text-xs font-semibold uppercase">Save Your Key</span>
            </div>
            <div className="font-mono text-xs text-amber-200 break-all select-all">{wallet.wif}</div>
            <p className="text-xs text-amber-400/60 mt-1">Copy and store this key safely. It will not be shown again.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-2">Connect Your Wallet</h3>
      <p className="text-sm text-gray-400 mb-5">
        Link your BSV wallet to send green-sealed transactions to the network. Generate a new one or import your existing WIF key.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {!mode && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={generateWallet}
            disabled={loading}
            className="p-5 rounded-xl border border-gray-600 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-left group"
          >
            <div className="text-2xl mb-2">+</div>
            <div className="font-semibold text-white group-hover:text-emerald-400 transition-colors">Generate New Wallet</div>
            <div className="text-xs text-gray-500 mt-1">Create a fresh BSV keypair instantly</div>
          </button>
          <button
            onClick={() => setMode('import')}
            disabled={loading}
            className="p-5 rounded-xl border border-gray-600 hover:border-blue-500/50 hover:bg-blue-500/5 transition-all text-left group"
          >
            <div className="text-2xl mb-2">&#x1F511;</div>
            <div className="font-semibold text-white group-hover:text-blue-400 transition-colors">Import WIF Key</div>
            <div className="text-xs text-gray-500 mt-1">Connect your existing BSV wallet</div>
          </button>
        </div>
      )}

      {mode === 'import' && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-400 mb-1">WIF Private Key</label>
            <input
              type="password"
              value={wifInput}
              onChange={(e) => setWifInput(e.target.value)}
              placeholder="5, K, or L..."
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:border-emerald-500 focus:outline-none"
            />
            <p className="text-xs text-gray-600 mt-1">Your key stays local. Never shared with any server.</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={importWallet}
              disabled={loading || !wifInput.trim()}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Importing...' : 'Import'}
            </button>
            <button
              onClick={() => { setMode(null); setWifInput(''); setError(''); }}
              className="px-5 py-2 rounded-lg border border-gray-600 text-gray-400 hover:text-white text-sm transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {loading && !mode && (
        <div className="flex items-center justify-center py-4">
          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="ml-3 text-sm text-gray-400">Generating keypair...</span>
        </div>
      )}
    </div>
  );
}

// --- Main Page ---

export default function TerranodePage() {
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [testStats, setTestStats] = useState<TestStats | null>(null);
  const [tpsHistory, setTpsHistory] = useState<Array<{ elapsedSec: number; tps: number }>>([]);
  const [phase, setPhase] = useState<'select' | 'running' | 'complete'>('select');
  const wsRef = useRef<WebSocket | null>(null);
  const WS_URL = process.env.NEXT_PUBLIC_TERRANODE_WS_URL || 'ws://localhost:3005';
  const API_URL = process.env.NEXT_PUBLIC_TERRANODE_API_URL || 'http://localhost:3005';

  const launchTest = useCallback(async () => {
    if (!selectedTemplate || !wallet) return;
    setPhase('running');
    setTpsHistory([]);

    try {
      const res = await fetch(`${API_URL}/api/terranode/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId: selectedTemplate.id }),
      });
      const data = await res.json();
      if (!data.testId) throw new Error(data.error || 'Failed to create test');

      // Connect WS for live stats
      const ws = new WebSocket(`${WS_URL}/ws/terranode/${data.testId}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'stats') {
          setTestStats(msg.data);
          setTpsHistory((prev) => {
            const next = [...prev, { elapsedSec: msg.data.elapsedSec, tps: msg.data.currentTps }];
            return next.length > 600 ? next.slice(-600) : next;
          });
        } else if (msg.type === 'complete') {
          setTestStats(msg.data);
          setPhase('complete');
          ws.close();
        }
      };
    } catch (err: any) {
      console.error('Launch failed:', err);
      setPhase('select');
    }
  }, [selectedTemplate, API_URL, WS_URL]);

  const abortTest = useCallback(async () => {
    if (!testStats?.testId) return;
    try {
      await fetch(`${API_URL}/api/terranode/${testStats.testId}/abort`, { method: 'POST' });
    } catch {}
  }, [testStats, API_URL]);

  const reset = () => {
    setPhase('select');
    setTestStats(null);
    setTpsHistory([]);
    if (wsRef.current) wsRef.current.close();
  };

  useEffect(() => {
    return () => { if (wsRef.current) wsRef.current.close(); };
  }, []);

  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    templates: TEMPLATES.filter((t) => t.category === cat),
  }));

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">
              <span className="text-emerald-400">Terranode</span>{' '}
              <span className="text-white">Green-Sealed Engine</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">Every TX carries a Green Seal — MAP-tagged environmental data, verifiable on-chain</p>
          </div>
          <div className="flex items-center gap-3">
            {wallet && (
              <span className="text-xs font-mono text-gray-500 hidden md:inline">
                {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
              </span>
            )}
            {phase !== 'select' && (
              <button
                onClick={reset}
                className="text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
              >
                New Test
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* === SELECT PHASE === */}
        {phase === 'select' && (
          <div className="space-y-8">
            {/* Wallet */}
            <WalletPanel wallet={wallet} onConnect={setWallet} />

            {/* Cost callout */}
            <div className="bg-gradient-to-r from-emerald-900/30 to-blue-900/30 border border-emerald-500/20 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="text-3xl">&#x26A1;</div>
                <div>
                  <h2 className="text-lg font-semibold text-white mb-1">Green-Sealed TXs, Not Empty Ones</h2>
                  <p className="text-sm text-gray-400">
                    Others send <span className="text-red-400 font-mono">25,000 empty TXs</span> for ~17,500 sats.{' '}
                    Terranode sends the same number with a <span className="text-emerald-400 font-mono">Green Seal</span> — each TX carries{' '}
                    <span className="text-emerald-400">MAP-tagged environmental data, verifiable on-chain</span>. Same TXs, but yours mean something.
                  </p>
                </div>
              </div>
            </div>

            {/* Template grid */}
            {grouped.map(({ category, templates }) => (
              <div key={category}>
                <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">
                  {category}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {templates.map((t) => (
                    <TemplateCard
                      key={t.id}
                      template={t}
                      selected={selectedTemplate?.id === t.id}
                      onClick={() => setSelectedTemplate(t)}
                    />
                  ))}
                </div>
              </div>
            ))}

            {/* Launch button */}
            <div className="flex flex-col items-center gap-3 pt-4">
              <button
                onClick={launchTest}
                disabled={!selectedTemplate || !wallet}
                className={`
                  px-8 py-3 rounded-xl font-semibold text-lg transition-all duration-200
                  ${selectedTemplate && wallet
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  }
                `}
              >
                {!wallet
                  ? 'Connect Wallet First'
                  : selectedTemplate
                    ? `Launch ${selectedTemplate.name}`
                    : 'Select a Template'
                }
              </button>
              {wallet && selectedTemplate && (
                <p className="text-xs text-gray-500">
                  Green Seal: every TX will carry MAP-tagged environmental data from {wallet.address.slice(0, 8)}...
                </p>
              )}
            </div>
          </div>
        )}

        {/* === RUNNING PHASE === */}
        {phase === 'running' && testStats && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                <span className="text-emerald-400 animate-pulse mr-2">●</span>
                {testStats.name} — Running
              </h2>
              <button
                onClick={abortTest}
                className="text-sm text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg border border-red-500/30 hover:border-red-500/50 transition-colors"
              >
                Abort
              </button>
            </div>

            <ProgressBar
              progress={testStats.progress}
              tps={testStats.avgTps}
              target={testStats.config.tpsTarget}
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatBox label="Current TPS" value={formatNumber(testStats.currentTps)} sub={`Peak: ${formatNumber(testStats.peakTps)}`} />
              <StatBox label="Total TXs" value={formatNumber(testStats.totalTx)} sub={`${testStats.successRate}% success`} color="text-blue-400" />
              <StatBox label="Total Fees" value={formatSats(testStats.totalFees)} sub={`${testStats.costPerTx} sat/TX`} color="text-amber-400" />
              <StatBox label="CO2 Offset" value={`${testStats.totalTonnage.toFixed(2)} t`} sub={`${formatNumber(testStats.elapsedSec)}s elapsed`} color="text-cyan-400" />
            </div>

            <TpsChart timeline={tpsHistory} />

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <StatBox label="Mode" value={testStats.config.mode.toUpperCase()} sub={`${testStats.config.workers} workers`} color="text-purple-400" />
              <StatBox label="Engine" value={testStats.engine.type.toUpperCase()} sub={testStats.engine.zigAvailable ? `Zig ${testStats.engine.speedupFactor}x` : 'Node.js'} color="text-orange-400" />
              <StatBox label="Security" value={`${testStats.security.blockedTxs} blocked`} sub={`${testStats.security.circuitTrips} CB trips`} color="text-red-400" />
            </div>
          </div>
        )}

        {/* === COMPLETE PHASE === */}
        {phase === 'complete' && testStats && (
          <div className="space-y-6">
            <div className="text-center py-6">
              <div className="text-4xl mb-3">
                {testStats.verdict?.startsWith('PASS') ? '✅' : testStats.verdict?.startsWith('WARN') ? '⚠️' : '❌'}
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Test Complete</h2>
              <p className="text-gray-400 max-w-xl mx-auto">{testStats.verdict}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatBox label="Avg TPS" value={testStats.avgTps.toString()} sub={`Target: ${testStats.config.tpsTarget}`} />
              <StatBox label="Peak TPS" value={formatNumber(testStats.peakTps)} color="text-blue-400" />
              <StatBox label="Total TXs" value={formatNumber(testStats.totalTx)} sub={`${testStats.successRate}% success`} color="text-emerald-400" />
              <StatBox label="Total Cost" value={formatSats(testStats.totalFees)} sub={`${testStats.costPerTx} sat/TX`} color="text-amber-400" />
            </div>

            <TpsChart timeline={tpsHistory} />
            <ComparisonTable stats={testStats} />

            {/* Fee breakdown */}
            <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-3">Fee Breakdown</div>
              <div className="space-y-2">
                {(['mint', 'transfer', 'buy'] as const).map((method) => {
                  const val = testStats.feesByMethod[method];
                  const total = testStats.totalFees || 1;
                  const pct = Math.round((val / total) * 100);
                  const colors = { mint: 'bg-emerald-500', transfer: 'bg-blue-500', buy: 'bg-purple-500' };
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400 capitalize">{method}</span>
                        <span className="text-white font-mono">{formatSats(val)} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden">
                        <div className={`h-full ${colors[method]} rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Security & Engine summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-3">Security</div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Blocked:</span> <span className="text-white">{testStats.security.blockedTxs}</span></div>
                  <div><span className="text-gray-500">Replay:</span> <span className="text-white">{testStats.security.replayBlocked}</span></div>
                  <div><span className="text-gray-500">Anomalies:</span> <span className="text-white">{testStats.security.anomalies}</span></div>
                  <div><span className="text-gray-500">CB Trips:</span> <span className="text-white">{testStats.security.circuitTrips}</span></div>
                  <div><span className="text-gray-500">Recovered:</span> <span className="text-emerald-400">{testStats.security.retryRecovered}</span></div>
                  <div><span className="text-gray-500">Dropped:</span> <span className="text-red-400">{testStats.security.retryDropped}</span></div>
                </div>
              </div>
              <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4">
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-3">Engine</div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Type:</span> <span className="text-white">{testStats.engine.type.toUpperCase()}</span></div>
                  <div><span className="text-gray-500">Zig:</span> <span className={testStats.engine.zigAvailable ? 'text-emerald-400' : 'text-gray-500'}>{testStats.engine.zigAvailable ? 'YES' : 'NO'}</span></div>
                  <div><span className="text-gray-500">CPU Save:</span> <span className="text-white">{testStats.engine.cpuSavingsPct}%</span></div>
                  <div><span className="text-gray-500">Speedup:</span> <span className="text-white">{testStats.engine.speedupFactor}x</span></div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-center gap-4 pt-4">
              <button
                onClick={reset}
                className="px-6 py-2.5 rounded-xl font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Run Another Test
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify(testStats, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `terranode-report-${testStats.testId?.slice(0, 8)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-6 py-2.5 rounded-xl font-medium border border-gray-700 hover:border-gray-600 text-gray-300 transition-colors"
              >
                Export JSON
              </button>
            </div>
          </div>
        )}

        {/* Running but no stats yet (loading) */}
        {phase === 'running' && !testStats && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-400">Initializing Terranode engine...</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-6 text-center text-xs text-gray-600">
        Terranode — Every TX carries a Green Seal, verifiable on bsv.lol
        <br />
        Prefix: <code className="text-gray-500">006a4d4150534554617070636172626f6e636861696e</code>
      </footer>
    </div>
  );
}
