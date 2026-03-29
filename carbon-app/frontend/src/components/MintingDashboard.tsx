'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * MintingDashboard: Panel de estado del pipeline de minting en tiempo real.
 *
 * Conecta al MintingPipeline HTTP API (puerto 3006) para mostrar:
 * - Estado del pipeline (IDLE/RUNNING/PAUSED/STOPPED)
 * - Progreso del acumulador hacia el proximo token
 * - Stats de minting (tokens, tonnage, readings, adapters)
 * - Tabla de mints recientes
 * - Estado de fuentes de datos (adapters)
 */

import { PIPELINE_API_URL } from '../config/api';
const API_BASE = PIPELINE_API_URL;
const STATUS_POLL_MS = 5_000;
const STATS_POLL_MS = 10_000;

// --- Types ---

type PipelineState = 'IDLE' | 'RUNNING' | 'PAUSED' | 'STOPPED';

interface AccumulatorInfo {
  currentReadings: number;
  threshold: number;
  readingRate: number; // readings per second
}

interface PipelineStatus {
  state: PipelineState;
  uptime: number; // seconds
  accumulator: AccumulatorInfo;
  adapters: AdapterStatus[];
}

interface MintRecord {
  batchId: string;
  tonnage: number;
  readingCount: number;
  sensors: string[];
  merkleRoot: string;
  timestamp: number;
}

interface AdapterStatus {
  name: string;
  connected: boolean;
  readingsCount: number;
  lastReadingTime: number | null;
  error?: string;
}

interface PipelineStats {
  tokensMinted: number;
  totalTonnage: number;
  readingsProcessed: number;
  activeAdapters: number;
  recentMints: MintRecord[];
}

// --- Component ---

export default function MintingDashboard() {
  const [status, setStatus] = useState<PipelineStatus | null>(null);
  const [stats, setStats] = useState<PipelineStats | null>(null);
  const [offline, setOffline] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/pipeline/status`);
      if (!res.ok) throw new Error('status fetch failed');
      const data: PipelineStatus = await res.json();
      if (mountedRef.current) {
        setStatus(data);
        setOffline(false);
      }
    } catch {
      if (mountedRef.current) setOffline(true);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/pipeline/stats`);
      if (!res.ok) throw new Error('stats fetch failed');
      const data: PipelineStats = await res.json();
      if (mountedRef.current) {
        setStats(data);
        setOffline(false);
      }
    } catch {
      if (mountedRef.current) setOffline(true);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchStatus();
    fetchStats();

    const statusInterval = setInterval(fetchStatus, STATUS_POLL_MS);
    const statsInterval = setInterval(fetchStats, STATS_POLL_MS);

    return () => {
      mountedRef.current = false;
      clearInterval(statusInterval);
      clearInterval(statsInterval);
    };
  }, [fetchStatus, fetchStats]);

  const handleAction = async (action: 'pause' | 'resume') => {
    setActionLoading(action);
    try {
      await fetch(`${API_BASE}/api/pipeline/${action}`, { method: 'POST' });
      await fetchStatus();
    } catch {
      // silently fail — next poll will update
    } finally {
      setActionLoading(null);
    }
  };

  // Derived values
  const accumulator = status?.accumulator;
  const accPct = accumulator
    ? Math.min(100, (accumulator.currentReadings / Math.max(1, accumulator.threshold)) * 100)
    : 0;
  const etaSeconds = accumulator && accumulator.readingRate > 0
    ? Math.ceil((accumulator.threshold - accumulator.currentReadings) / accumulator.readingRate)
    : null;

  // --- Offline state ---
  if (offline && !status && !stats) {
    return (
      <div className="p-6 bg-gray-950 min-h-screen text-white flex items-center justify-center">
        <div className="bg-gray-800 rounded-xl p-8 border border-red-500/30 text-center max-w-md">
          <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
            <span className="text-red-400 text-xl font-bold">!</span>
          </div>
          <h2 className="text-xl font-bold text-red-400 mb-2">Pipeline Offline</h2>
          <p className="text-sm text-gray-400">
            No se pudo conectar al MintingPipeline en {API_BASE}.
            Verifica que el servicio este activo en el puerto 3006.
          </p>
          <button
            onClick={() => { fetchStatus(); fetchStats(); }}
            className="mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-gray-300 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Minting Pipeline</h1>
          <p className="text-sm text-gray-400 mt-1">
            Estado en tiempo real del proceso de tokenizacion
          </p>
        </div>
        {offline && (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/40">
            CONN ERROR
          </span>
        )}
      </div>

      {/* a) Pipeline State Bar */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <StateIndicator state={status?.state ?? 'IDLE'} />
            <div>
              <p className="text-sm font-medium text-white">
                {status?.state ?? 'IDLE'}
              </p>
              <p className="text-xs text-gray-500">
                Uptime: {formatUptime(status?.uptime ?? 0)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleAction('pause')}
              disabled={actionLoading !== null || status?.state !== 'RUNNING'}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                status?.state === 'RUNNING'
                  ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/40'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'pause' ? 'Pausando...' : 'Pausar'}
            </button>
            <button
              onClick={() => handleAction('resume')}
              disabled={actionLoading !== null || status?.state !== 'PAUSED'}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                status?.state === 'PAUSED'
                  ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/40'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'resume' ? 'Reanudando...' : 'Reanudar'}
            </button>
          </div>
        </div>
      </div>

      {/* b) Accumulator Progress */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-6">
          Progreso del Acumulador
        </h3>
        <div className="flex flex-col items-center">
          {/* Circular progress */}
          <div className="relative w-48 h-48 mb-4">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
              {/* Background circle */}
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#374151"
                strokeWidth="10"
              />
              {/* Progress arc */}
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="url(#accGradient)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${accPct * 3.267} ${326.7 - accPct * 3.267}`}
                className="transition-all duration-700 ease-out"
              />
              <defs>
                <linearGradient id="accGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#374151" />
                  <stop offset={`${Math.max(10, accPct)}%`} stopColor="#10B981" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white">
                {accumulator?.currentReadings?.toLocaleString() ?? '0'}
              </span>
              <span className="text-sm text-gray-400">
                / {accumulator?.threshold?.toLocaleString() ?? '1,000'}
              </span>
              <span className="text-xs text-emerald-400 font-medium mt-1">
                {accPct.toFixed(1)}%
              </span>
            </div>
          </div>
          {/* ETA */}
          <div className="text-center">
            <p className="text-sm text-gray-400">
              Velocidad: <span className="text-white font-mono">
                {accumulator?.readingRate?.toFixed(1) ?? '0'} reads/s
              </span>
            </p>
            {etaSeconds !== null && etaSeconds > 0 && (
              <p className="text-sm text-gray-400 mt-1">
                Proximo mint en ~<span className="text-emerald-400 font-mono">
                  {formatUptime(etaSeconds)}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* c) Minting Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Tokens Minted"
          value={stats?.tokensMinted?.toLocaleString() ?? '0'}
          unit="tokens"
          color="text-emerald-400"
          icon={
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="CO2 Total"
          value={stats?.totalTonnage?.toFixed(2) ?? '0.00'}
          unit="ton"
          color="text-emerald-400"
          icon={
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="Readings"
          value={stats?.readingsProcessed?.toLocaleString() ?? '0'}
          unit="procesados"
          color="text-blue-400"
          icon={
            <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        />
        <StatCard
          label="Adapters Activos"
          value={stats?.activeAdapters?.toString() ?? '0'}
          unit="fuentes"
          color="text-purple-400"
          icon={
            <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          }
        />
      </div>

      {/* d) Recent Mints Table */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
          Mints Recientes
        </h3>
        {stats?.recentMints && stats.recentMints.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase border-b border-gray-700">
                  <th className="text-left py-2 pr-4">Batch ID</th>
                  <th className="text-right py-2 px-4">Tonnage</th>
                  <th className="text-right py-2 px-4">Readings</th>
                  <th className="text-left py-2 px-4">Sensores</th>
                  <th className="text-left py-2 px-4">Merkle Root</th>
                  <th className="text-right py-2 pl-4">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentMints.slice(0, 10).map((mint) => (
                  <tr
                    key={mint.batchId}
                    className="border-b border-gray-700/50 hover:bg-gray-700/30 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-4 font-mono text-emerald-400">
                      {truncate(mint.batchId, 12)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-white font-mono">
                      {mint.tonnage.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-gray-300 font-mono">
                      {mint.readingCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-gray-300">
                      {mint.sensors.slice(0, 3).join(', ')}
                      {mint.sensors.length > 3 ? ` +${mint.sensors.length - 3}` : ''}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-gray-500 text-xs">
                      {truncate(mint.merkleRoot, 16)}
                    </td>
                    <td className="py-2.5 pl-4 text-right text-gray-400 text-xs">
                      {formatTimestamp(mint.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-32 flex items-center justify-center text-gray-500 text-sm">
            No hay mints registrados aun
          </div>
        )}
      </div>

      {/* e) Data Source Status */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
          Fuentes de Datos (Adapters)
        </h3>
        {status?.adapters && status.adapters.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {status.adapters.map((adapter) => (
              <AdapterCard key={adapter.name} adapter={adapter} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {['OpenAQ', 'HTTP Push', 'MQTT', 'Mock'].map((name) => (
              <AdapterCard
                key={name}
                adapter={{
                  name,
                  connected: false,
                  readingsCount: 0,
                  lastReadingTime: null,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Sub-components ---

function StateIndicator({ state }: { state: PipelineState }) {
  const config: Record<PipelineState, { bg: string; ring: string; pulse: boolean }> = {
    IDLE: { bg: 'bg-gray-500', ring: 'ring-gray-500/30', pulse: false },
    RUNNING: { bg: 'bg-emerald-500', ring: 'ring-emerald-500/30', pulse: true },
    PAUSED: { bg: 'bg-amber-500', ring: 'ring-amber-500/30', pulse: false },
    STOPPED: { bg: 'bg-red-500', ring: 'ring-red-500/30', pulse: false },
  };
  const c = config[state] ?? config.IDLE;

  return (
    <span className={`
      relative flex h-4 w-4 items-center justify-center
    `}>
      {c.pulse && (
        <span className={`absolute inline-flex h-full w-full rounded-full ${c.bg} opacity-40 animate-ping`} />
      )}
      <span className={`relative inline-flex rounded-full h-3 w-3 ${c.bg} ring-4 ${c.ring}`} />
    </span>
  );
}

function StatCard({
  label,
  value,
  unit,
  color,
  icon,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <p className="text-xs text-gray-400 uppercase tracking-wider">{label}</p>
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`text-3xl font-bold ${color}`}>{value}</span>
        <span className="text-sm text-gray-500">{unit}</span>
      </div>
    </div>
  );
}

function AdapterCard({ adapter }: { adapter: AdapterStatus }) {
  const hasError = !!adapter.error;
  const borderColor = hasError
    ? 'border-red-500/50'
    : adapter.connected
      ? 'border-emerald-500/30'
      : 'border-gray-700';
  const dotColor = hasError
    ? 'bg-red-500'
    : adapter.connected
      ? 'bg-emerald-500'
      : 'bg-gray-600';
  const statusLabel = hasError
    ? 'Error'
    : adapter.connected
      ? 'Conectado'
      : 'Inactivo';
  const statusColor = hasError
    ? 'text-red-400'
    : adapter.connected
      ? 'text-emerald-400'
      : 'text-gray-500';

  return (
    <div className={`bg-gray-900 rounded-lg p-4 border ${borderColor}`}>
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
        <span className="text-sm font-medium text-white">{adapter.name}</span>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Estado</span>
          <span className={`font-medium ${statusColor}`}>{statusLabel}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Readings</span>
          <span className="text-gray-300 font-mono">
            {adapter.readingsCount.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Ultima lectura</span>
          <span className="text-gray-400">
            {adapter.lastReadingTime
              ? formatTimestamp(adapter.lastReadingTime)
              : '—'}
          </span>
        </div>
        {hasError && (
          <p className="text-xs text-red-400 mt-1 truncate" title={adapter.error}>
            {adapter.error}
          </p>
        )}
      </div>
    </div>
  );
}

// --- Helpers ---

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h ${rm}m`;
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function truncate(str: string, len: number): string {
  if (str.length <= len) return str;
  return str.slice(0, len) + '...';
}
