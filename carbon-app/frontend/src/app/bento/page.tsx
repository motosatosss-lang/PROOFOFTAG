'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import TxFeed, { FeedTx } from '@/components/TxFeed';
import StatsPanel, { NetworkStats } from '@/components/StatsPanel';
import MerkleVisualizer, { MerkleTreeData, MerkleLeaf } from '@/components/MerkleVisualizer';
import { SensorMarker, MapPulseEvent, DEFAULT_SENSORS } from '@/components/SensorMap';

// Dynamic import for Leaflet (SSR-unsafe)
const SensorMap = dynamic(() => import('@/components/SensorMap'), { ssr: false });

/**
 * CarbonChain 2.0 — Bento Grid Dashboard
 *
 * Layout:
 * ┌─────────────────────────────────┬──────────┐
 * │          SENSOR MAP             │ TX FEED  │
 * │        (Leaflet dark)           │  (live)  │
 * │                                 │          │
 * ├───────────────────┬─────────────┤          │
 * │   STATS PANEL     │   MERKLE    │          │
 * │  (red + balance)  │   TREE VIZ  │          │
 * └───────────────────┴─────────────┴──────────┘
 *
 * WebSocket: mission on :8008
 * Click-to-trace: TX → highlight sensor + Merkle branch
 */

import { MISSION_WS_URL } from '../../config/api';
const WS_URL = MISSION_WS_URL;
const RENDER_INTERVAL_MS = 100; // 10 FPS
const MAX_TX_HISTORY = 50;
const MAX_PULSES = 20;

// Sensor city lookup
const SENSOR_CITIES: Record<string, string> = {
  'SENSOR-CO2-001': 'Madrid', 'SENSOR-CO2-002': 'Amazonia', 'SENSOR-CO2-003': 'Singapur',
  'SENSOR-CO2-004': 'Londres', 'SENSOR-CO2-005': 'Sydney', 'SENSOR-CO2-006': 'Tokyo',
  'SENSOR-CO2-007': 'Berlin', 'SENSOR-CO2-008': 'Nairobi', 'SENSOR-CO2-009': 'Vancouver',
  'SENSOR-CO2-010': 'Rio', 'sc-madrid': 'Madrid', 'sc-amazonia': 'Amazonia',
  'sc-singapur': 'Singapur', 'sc-london': 'Londres', 'sc-sydney': 'Sydney',
};

// Simulated Merkle tree from batch data
function buildMerkleFromTxs(txs: FeedTx[]): MerkleTreeData | null {
  if (txs.length === 0) return null;

  // Use last 8 TXs for visual clarity
  const leaves: MerkleLeaf[] = txs.slice(0, 8).map((tx) => ({
    hash: tx.txid.slice(0, 16) + tx.txid.slice(-16),
    sensorId: tx.sensorId,
    txid: tx.txid,
    tonnage: tx.tonnage,
  }));

  // Build simple binary tree levels
  const levels: string[][] = [leaves.map((l) => l.hash)];
  let current = levels[0];

  while (current.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i];
      const right = current[i + 1] || current[i]; // duplicate if odd
      // Simulated hash combination (truncated for display)
      const combined = hashPair(left, right);
      next.push(combined);
    }
    levels.push(next);
    current = next;
  }

  return {
    root: current[0] || '',
    leaves,
    levels,
    timestamp: Date.now(),
  };
}

// Simple deterministic hash pair (visual only, not cryptographic)
function hashPair(a: string, b: string): string {
  let hash = 0;
  const str = a + b;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit int
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return hex + hex.slice(0, 8) + hex.slice(0, 8) + hex.slice(0, 8);
}

// Tab definitions — href null means stay on /bento
const TABS = [
  { id: 'dashboard',   label: 'Dashboard',   icon: '|||', href: null },
  { id: 'monitor',     label: 'Monitor',     icon: '>>', href: '/admin/monitor' },
  { id: 'treasury',    label: 'Treasury',    icon: '$',  href: '/treasury' },
  { id: 'marketplace', label: 'Marketplace', icon: '<>', href: '/marketplace' },
  { id: 'impact',      label: 'Impact',      icon: 'CO2', href: '/impact' },
] as const;

// Gear definitions (from mission24h)
const GEARS = [
  { id: 'tps5',   label: '5 TPS',   color: 'bg-blue-500' },
  { id: 'tps10',  label: '10 TPS',  color: 'bg-cyan-500' },
  { id: 'tps25',  label: '25 TPS',  color: 'bg-emerald-500' },
  { id: 'tps33',  label: '33 TPS',  color: 'bg-yellow-500' },
  { id: 'tps50',  label: '50 TPS',  color: 'bg-orange-500' },
  { id: 'tps100', label: '100 TPS', color: 'bg-red-500' },
] as const;

export default function BentoPage() {
  // --- State ---
  const [transactions, setTransactions] = useState<FeedTx[]>([]);
  const [sensors, setSensors] = useState<SensorMarker[]>(DEFAULT_SENSORS);
  const [pulses, setPulses] = useState<MapPulseEvent[]>([]);
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [connected, setConnected] = useState(false);
  const [selectedTxid, setSelectedTxid] = useState<string | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<string | null>(null);
  const [engineOn, setEngineOn] = useState(false);
  const router = useRouter();
  const [currentGear, setCurrentGear] = useState('tps25');
  const [showGearMenu, setShowGearMenu] = useState(false);

  // --- Buffers (10 FPS pattern) ---
  const txBufferRef = useRef<FeedTx[]>([]);
  const pulseBufferRef = useRef<MapPulseEvent[]>([]);
  const statsBufferRef = useRef<NetworkStats | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // --- Merkle tree from current TXs ---
  const merkleTree = useMemo(() => buildMerkleFromTxs(transactions), [transactions]);

  // --- 10 FPS render flush ---
  useEffect(() => {
    const interval = setInterval(() => {
      if (txBufferRef.current.length > 0) {
        setTransactions((prev) => {
          const merged = [...txBufferRef.current, ...prev].slice(0, MAX_TX_HISTORY);
          txBufferRef.current = [];
          return merged;
        });
      }
      if (pulseBufferRef.current.length > 0) {
        setPulses((prev) => {
          const merged = [...prev, ...pulseBufferRef.current].slice(-MAX_PULSES);
          pulseBufferRef.current = [];
          return merged;
        });
      }
      if (statsBufferRef.current) {
        setStats(statsBufferRef.current);
        statsBufferRef.current = null;
      }
    }, RENDER_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  // --- WebSocket connection to mission :8008 ---
  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let destroyed = false;

    function connect() {
      if (destroyed) return;

      try {
        const ws = new WebSocket(WS_URL);

        ws.onopen = () => setConnected(true);

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);

            // mission24h emits: mission_tx, mission_stats
            if (msg.type === 'mission_tx' && msg.data) {
              const d = msg.data;
              const sensorId = d.sensorId || d.sensor || 'unknown';
              const city = SENSOR_CITIES[sensorId] || sensorId;

              const feedTx: FeedTx = {
                txid: d.txid || d.txId || `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                sensorId,
                city,
                co2_ppm: d.co2_ppm || d.co2 || 420,
                tonnage: d.tonnage || 0.35,
                fee: d.fee || d.feeSats || 105,
                timestamp: d.timestamp || Date.now(),
                merkleRoot: d.merkleRoot,
              };

              txBufferRef.current.push(feedTx);
              pulseBufferRef.current.push({
                sensorId,
                txid: feedTx.txid,
                tonnage: feedTx.tonnage,
                timestamp: feedTx.timestamp,
              });
            }

            // TX individual (legacy format)
            if (msg.type === 'tx' && msg.data) {
              const d = msg.data;
              const sensorId = d.sensor || d.sensorId || 'unknown';
              const city = SENSOR_CITIES[sensorId] || sensorId;

              const feedTx: FeedTx = {
                txid: d.txid || `sim-${Date.now()}`,
                sensorId,
                city,
                co2_ppm: d.sensorData?.readings?.co2_ppm || 420,
                tonnage: d.tonnage || 0.35,
                fee: d.fee || 105,
                timestamp: d.timestamp || Date.now(),
              };

              txBufferRef.current.push(feedTx);
              pulseBufferRef.current.push({
                sensorId,
                txid: feedTx.txid,
                tonnage: feedTx.tonnage,
                timestamp: feedTx.timestamp,
              });
            }

            if (msg.type === 'mission_stats' && msg.data) {
              const d = msg.data;
              statsBufferRef.current = {
                tps: d.tps || d.currentTps || 0,
                peakTps: d.peakTps || 0,
                totalTx: d.totalTx || d.batchesOk || 0,
                successRate: d.successRate ?? (d.batchesOk && d.batchesFailed !== undefined
                  ? (d.batchesOk / Math.max(1, d.batchesOk + d.batchesFailed)) * 100
                  : 100),
                totalFees: d.totalFees || d.spentSats || 0,
                totalCo2: d.totalCo2 || d.totalTonnage || 0,
                balance: d.balance || d.balanceSats || 0,
                utxoCount: d.utxoCount || d.utxos || 0,
                uptime: d.uptime || d.elapsed || 0,
                avgLatencyMs: d.avgLatencyMs || d.avgLatency || 0,
              };
            }

            if (msg.type === 'stats' && msg.data) {
              const d = msg.data;
              statsBufferRef.current = {
                tps: d.currentTps || 0,
                peakTps: d.peakTps || 0,
                totalTx: d.totalTx || 0,
                successRate: d.successTx ? (d.successTx / Math.max(1, d.totalTx)) * 100 : 100,
                totalFees: d.totalFees || 0,
                totalCo2: d.totalTonnage || 0,
                balance: 0,
                utxoCount: 0,
                uptime: d.uptime || 0,
                avgLatencyMs: 0,
              };
            }
          } catch { /* ignore parse errors */ }
        };

        ws.onclose = () => {
          setConnected(false);
          if (!destroyed) {
            reconnectTimer = setTimeout(connect, 3000);
          }
        };

        ws.onerror = () => ws.close();
        wsRef.current = ws;
      } catch {
        if (!destroyed) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      }
    }

    connect();

    return () => {
      destroyed = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  // --- Click-to-trace handlers ---
  const handleTxClick = useCallback((txid: string) => {
    setSelectedTxid((prev) => (prev === txid ? null : txid));
    // Find sensor for this TX and highlight on map
    const tx = transactions.find((t) => t.txid === txid) || txBufferRef.current.find((t) => t.txid === txid);
    if (tx) {
      setSelectedSensor(tx.sensorId);
    }
  }, [transactions]);

  const handleSensorClick = useCallback((sensorId: string) => {
    setSelectedSensor((prev) => (prev === sensorId ? null : sensorId));
    // Find most recent TX for this sensor and highlight
    const tx = transactions.find((t) => t.sensorId === sensorId);
    if (tx) {
      setSelectedTxid(tx.txid);
    }
  }, [transactions]);

  const handleMerkleLeafClick = useCallback((txid: string) => {
    handleTxClick(txid);
  }, [handleTxClick]);

  // --- Engine control: send gear command via WS ---
  const sendGearCommand = useCallback((gear: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'set_gear', gear }));
    }
    setCurrentGear(gear);
    setShowGearMenu(false);
  }, []);

  const toggleEngine = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: engineOn ? 'stop' : 'start' }));
    }
    setEngineOn((prev) => !prev);
  }, [engineOn]);

  // Auto-detect engine state from stats
  useEffect(() => {
    if (stats && stats.tps > 0) setEngineOn(true);
  }, [stats]);

  const activeGearInfo = GEARS.find((g) => g.id === currentGear) || GEARS[2];

  return (
    <div className="min-h-screen bg-[#0d1117] text-white select-none">
      {/* ===== TOP BAR ===== */}
      <div className="h-12 border-b border-gray-800 flex items-center justify-between px-4">
        {/* Left: Logo + Tabs */}
        <div className="flex items-center gap-1">
          {/* Logo */}
          <div className="flex items-center gap-2 mr-4 pr-4 border-r border-gray-800">
            <div className="w-7 h-7 rounded-lg bg-carbon/20 flex items-center justify-center">
              <span className="text-carbon font-bold text-sm">CC</span>
            </div>
            <span className="text-sm font-semibold text-gray-200 hidden sm:inline">CarbonChain</span>
            <span className="text-[10px] bg-carbon/10 text-carbon px-2 py-0.5 rounded-full font-medium">
              MAINNET
            </span>
          </div>

          {/* Tab navigation */}
          {TABS.map((tab) => {
            const isActive = tab.href === null; // Dashboard is always active on /bento
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.href) {
                    router.push(tab.href);
                  }
                }}
                className={`
                  px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150
                  ${isActive
                    ? 'bg-carbon/15 text-carbon border border-carbon/30'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 border border-transparent'
                  }
                `}
              >
                <span className="font-mono mr-1.5 opacity-60">{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right: Engine controls + Status */}
        <div className="flex items-center gap-3">
          {/* Gear selector */}
          <div className="relative">
            <button
              onClick={() => setShowGearMenu((p) => !p)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-all ${
                engineOn
                  ? 'border-carbon/40 text-carbon bg-carbon/10 hover:bg-carbon/20'
                  : 'border-gray-700 text-gray-500 bg-gray-800/50 hover:bg-gray-800'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${activeGearInfo.color}`} />
              {activeGearInfo.label}
              <span className="text-gray-600 ml-0.5">&#9662;</span>
            </button>

            {/* Gear dropdown */}
            {showGearMenu && (
              <div className="absolute top-full right-0 mt-1 w-36 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-50 py-1">
                {GEARS.map((gear) => (
                  <button
                    key={gear.id}
                    onClick={() => sendGearCommand(gear.id)}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs font-mono hover:bg-gray-800 transition-colors ${
                      currentGear === gear.id ? 'text-carbon' : 'text-gray-400'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${gear.color}`} />
                    {gear.label}
                    {currentGear === gear.id && <span className="ml-auto text-carbon">&#10003;</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* POWER button */}
          <button
            onClick={toggleEngine}
            className={`
              w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 border-2
              ${engineOn
                ? 'bg-carbon/20 border-carbon text-carbon shadow-lg shadow-carbon/30 hover:bg-carbon/30'
                : 'bg-gray-800 border-gray-600 text-gray-500 hover:border-gray-400 hover:text-gray-300'
              }
            `}
            title={engineOn ? 'Detener mision' : 'Iniciar mision'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2v8" />
              <path d="M17.66 6.34A8 8 0 1 1 6.34 6.34" />
            </svg>
          </button>

          {/* Connection status */}
          <div className={`flex items-center gap-1.5 text-xs ${connected ? 'text-carbon' : 'text-gray-600'}`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-carbon animate-pulse' : 'bg-gray-600'}`} />
            {connected ? 'EN VIVO' : 'OFF'}
          </div>

          {/* TPS counter */}
          {stats && (
            <span className={`text-sm font-bold font-mono ${
              stats.tps >= 30 ? 'text-carbon' : stats.tps > 0 ? 'text-yellow-400' : 'text-gray-600'
            }`}>
              {stats.tps} <span className="text-[10px] font-normal text-gray-500">TPS</span>
            </span>
          )}
        </div>
      </div>

      {/* ===== BENTO GRID ===== */}
      <div className="p-3 h-[calc(100vh-48px)] grid grid-cols-12 grid-rows-6 gap-3">
        {/* MAP — 8 cols, 4 rows */}
        <div className="col-span-8 row-span-4">
          <SensorMap
            sensors={sensors}
            pulses={pulses}
            selectedSensor={selectedSensor}
            onSensorClick={handleSensorClick}
          />
        </div>

        {/* TX FEED — 4 cols, full height */}
        <div className="col-span-4 row-span-6">
          <TxFeed
            transactions={transactions}
            selectedTxid={selectedTxid}
            onTxClick={handleTxClick}
            connected={connected}
          />
        </div>

        {/* STATS PANEL — 4 cols, 2 rows */}
        <div className="col-span-4 row-span-2">
          <StatsPanel
            stats={stats}
            connected={connected}
          />
        </div>

        {/* MERKLE TREE — 4 cols, 2 rows */}
        <div className="col-span-4 row-span-2">
          <MerkleVisualizer
            tree={merkleTree}
            highlightedTxid={selectedTxid}
            onLeafClick={handleMerkleLeafClick}
          />
        </div>
      </div>

      {/* Close gear menu on outside click */}
      {showGearMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowGearMenu(false)} />
      )}
    </div>
  );
}
