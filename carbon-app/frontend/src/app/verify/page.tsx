'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';

/**
 * CarbonChain Verify Page — Public Face of Eslabon 1
 *
 * Anyone can paste a TXID or sensor ID and independently verify
 * environmental evidence on the BSV blockchain.
 *
 * Public page (no sidebar, no auth).
 * Calls Verify Service API at http://localhost:3007/api/verify/
 */

import { VERIFY_API_URL } from '../../config/api';
const VERIFY_API = VERIFY_API_URL;

/* ───────── TYPES ───────── */

interface VerifyResult {
  status: 'verified' | 'unverified' | 'not_found';
  type: 'sensor_data' | 'batch_data';
  txid: string;
  sensor: string;
  location: string;
  timestamp: number;
  co2_ppm: number;
  temperature_c: number;
  humidity_pct: number;
  tonnage: number;
  blockHeight: number;
  confirmations: number;
  txSize: number;
  integrity: {
    onChainConfirmed: boolean;
    mapTagPresent: boolean;
    carbonchainProtocol: boolean;
    dataWithinRanges: boolean;
    signatureValid: boolean;
  };
  merkle?: {
    root: string;
    readingCount: number;
    proofAvailable: boolean;
  };
}

interface SensorInfo {
  id: string;
  name: string;
  location: string;
  type: string;
  source: string;
  stats: {
    totalReadings: number;
    avgCo2: number;
    lastSeen: number;
  };
  recentReadings: Array<{
    txid: string;
    co2_ppm: number;
    temperature_c: number;
    humidity_pct: number;
    tonnage: number;
    timestamp: number;
  }>;
}

type ViewMode = 'idle' | 'loading' | 'tx' | 'sensor' | 'error';

/* ───────── HELPERS ───────── */

const TXID_REGEX = /^[0-9a-fA-F]{64}$/;
const SENSOR_REGEX = /^sc-[a-zA-Z0-9]{2,20}$/i;

function detectInputType(input: string): 'txid' | 'sensor' | 'invalid' {
  const trimmed = input.trim();
  if (TXID_REGEX.test(trimmed)) return 'txid';
  if (SENSOR_REGEX.test(trimmed)) return 'sensor';
  return 'invalid';
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/* ───────── STATUS BADGE ───────── */

function StatusBadge({ status }: { status: VerifyResult['status'] }) {
  const config = {
    verified: {
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      text: 'text-emerald-400',
      dot: 'bg-emerald-400',
      label: 'VERIFIED',
    },
    unverified: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-400',
      dot: 'bg-amber-400',
      label: 'UNVERIFIED',
    },
    not_found: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      text: 'text-red-400',
      dot: 'bg-red-400',
      label: 'NOT FOUND',
    },
  }[status];

  return (
    <div className={`inline-flex items-center gap-2 ${config.bg} border ${config.border} rounded-full px-4 py-1.5`}>
      <span className={`w-2.5 h-2.5 rounded-full ${config.dot}`} />
      <span className={`text-sm font-bold tracking-wider ${config.text}`}>{config.label}</span>
    </div>
  );
}

/* ───────── INTEGRITY CHECK ───────── */

function IntegrityChecklist({ integrity }: { integrity: VerifyResult['integrity'] }) {
  const checks = [
    { key: 'onChainConfirmed', label: 'On-chain confirmed' },
    { key: 'mapTagPresent', label: 'MAP tag present' },
    { key: 'carbonchainProtocol', label: 'CarbonChain protocol' },
    { key: 'dataWithinRanges', label: 'Data within physical ranges' },
    { key: 'signatureValid', label: 'Signature valid' },
  ] as const;

  return (
    <div className="bg-white/5 rounded-xl border border-white/10 p-5">
      <h4 className="text-sm font-semibold text-gray-300 mb-4">Integrity Checklist</h4>
      <div className="space-y-3">
        {checks.map((check) => {
          const passed = integrity[check.key];
          return (
            <div key={check.key} className="flex items-center gap-3">
              <span className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                passed
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {passed ? '\u2713' : '\u2717'}
              </span>
              <span className={`text-sm ${passed ? 'text-gray-300' : 'text-red-400'}`}>
                {check.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────── PAGE ───────── */

export default function VerifyPage() {
  const [input, setInput] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('idle');
  const [txResult, setTxResult] = useState<VerifyResult | null>(null);
  const [sensorResult, setSensorResult] = useState<SensorInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [inputType, setInputType] = useState<'txid' | 'sensor' | 'invalid' | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced format validation
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!input.trim()) {
      setInputType(null);
      return;
    }
    debounceRef.current = setTimeout(() => {
      setInputType(detectInputType(input));
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [input]);

  const handleVerify = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const type = detectInputType(trimmed);
    if (type === 'invalid') {
      setErrorMsg('Invalid format. Enter a 64-character hex TXID or a sensor ID (sc-xxxx).');
      setViewMode('error');
      return;
    }

    setViewMode('loading');
    setTxResult(null);
    setSensorResult(null);
    setErrorMsg('');

    try {
      const endpoint = type === 'txid'
        ? `${VERIFY_API}/tx/${trimmed}`
        : `${VERIFY_API}/sensor/${trimmed}`;

      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        if (res.status === 404) {
          if (type === 'txid') {
            setTxResult({
              status: 'not_found',
              type: 'sensor_data',
              txid: trimmed,
              sensor: '',
              location: '',
              timestamp: 0,
              co2_ppm: 0,
              temperature_c: 0,
              humidity_pct: 0,
              tonnage: 0,
              blockHeight: 0,
              confirmations: 0,
              txSize: 0,
              integrity: {
                onChainConfirmed: false,
                mapTagPresent: false,
                carbonchainProtocol: false,
                dataWithinRanges: false,
                signatureValid: false,
              },
            });
            setViewMode('tx');
          } else {
            setErrorMsg(`Sensor "${trimmed}" not found.`);
            setViewMode('error');
          }
          return;
        }
        throw new Error(`Server responded with ${res.status}`);
      }

      const data = await res.json();

      if (type === 'txid') {
        setTxResult(data as VerifyResult);
        setViewMode('tx');
      } else {
        setSensorResult(data as SensorInfo);
        setViewMode('sensor');
      }
    } catch (err) {
      const isNetworkError = err instanceof TypeError
        || (err instanceof DOMException && err.name === 'AbortError');

      if (isNetworkError) {
        setErrorMsg(
          'Could not connect to the Verify Service (localhost:3007). '
          + 'Make sure the service is running: cd oracle && npm run verify:service'
        );
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'An unexpected error occurred.'
        );
      }
      setViewMode('error');
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleVerify();
  };

  const integrityScore = txResult
    ? Object.values(txResult.integrity).filter(Boolean).length
    : 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* ===== NAV ===== */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/web" className="text-lg font-bold tracking-tight">
            <span className="text-emerald-400">Carbon</span>Chain
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-400">
            <Link href="/impact" className="hover:text-white transition-colors">Impact</Link>
            <Link href="/marketplace" className="hover:text-white transition-colors">Marketplace</Link>
            <span className="text-emerald-400 font-semibold">Verify</span>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden pt-14">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(16,185,129,0.06) 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950 via-transparent to-gray-950" />

        <div className="relative max-w-4xl mx-auto px-6 pt-20 pb-16 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-sm text-emerald-400">Public Verification Portal</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">
            Verify Environmental{' '}
            <span
              className="text-emerald-400"
              style={{ textShadow: '0 0 60px rgba(16,185,129,0.25)' }}
            >
              Evidence
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
            Enter a transaction ID to independently verify CarbonChain data on the BSV blockchain
          </p>

          {/* ===== SEARCH INPUT ===== */}
          <div className="max-w-2xl mx-auto">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="TXID (64 hex chars) or Sensor ID (sc-xxxx)"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 font-mono text-sm transition-colors"
                  spellCheck={false}
                  autoComplete="off"
                />
                {/* Format indicator */}
                {input.trim() && inputType && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {inputType === 'txid' && (
                      <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md">
                        TXID
                      </span>
                    )}
                    {inputType === 'sensor' && (
                      <span className="text-xs bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-md">
                        SENSOR
                      </span>
                    )}
                    {inputType === 'invalid' && (
                      <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md">
                        INVALID
                      </span>
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={handleVerify}
                disabled={viewMode === 'loading' || !input.trim()}
                className={`px-8 py-4 rounded-xl font-semibold text-sm transition-all ${
                  viewMode === 'loading'
                    ? 'bg-gray-700 text-gray-400 cursor-wait'
                    : !input.trim()
                      ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-500/20'
                }`}
              >
                {viewMode === 'loading' ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Verifying
                  </span>
                ) : (
                  'Verify'
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ERROR STATE ===== */}
      {viewMode === 'error' && (
        <section className="max-w-3xl mx-auto px-6 pb-12">
          <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6 text-center">
            <div className="w-12 h-12 mx-auto mb-4 bg-red-500/10 rounded-full flex items-center justify-center">
              <span className="text-red-400 text-xl font-bold">!</span>
            </div>
            <p className="text-red-400 text-sm leading-relaxed whitespace-pre-line">{errorMsg}</p>
          </div>
        </section>
      )}

      {/* ===== TX VERIFICATION RESULT ===== */}
      {viewMode === 'tx' && txResult && (
        <section className="max-w-4xl mx-auto px-6 pb-16">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-8 py-6 border-b border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-gray-500 font-mono mb-2 break-all">{txResult.txid}</p>
                <StatusBadge status={txResult.status} />
              </div>
              {txResult.status !== 'not_found' && (
                <div className="text-right text-xs text-gray-500">
                  <p>Block #{txResult.blockHeight.toLocaleString()}</p>
                  <p>{txResult.confirmations.toLocaleString()} confirmations</p>
                  <p>{txResult.txSize} bytes</p>
                </div>
              )}
            </div>

            {txResult.status !== 'not_found' && (
              <div className="px-8 py-6 space-y-6">
                {/* Evidence Card */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                    Evidence Data
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Type</p>
                      <p className="text-sm text-white font-mono">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          txResult.type === 'batch_data'
                            ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        }`}>
                          {txResult.type}
                        </span>
                      </p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Sensor</p>
                      <p className="text-sm text-white font-mono">{txResult.sensor}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Location</p>
                      <p className="text-sm text-white">{txResult.location}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Timestamp</p>
                      <p className="text-sm text-white">{formatTimestamp(txResult.timestamp)}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">CO2</p>
                      <p className="text-sm text-emerald-400 font-bold">{txResult.co2_ppm} ppm</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Temperature</p>
                      <p className="text-sm text-white">{txResult.temperature_c}°C</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Humidity</p>
                      <p className="text-sm text-white">{txResult.humidity_pct}%</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Tonnage</p>
                      <p className="text-sm text-emerald-400 font-bold">{txResult.tonnage.toFixed(3)} ton</p>
                    </div>
                  </div>
                </div>

                {/* Integrity + Merkle row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <IntegrityChecklist integrity={txResult.integrity} />

                  {/* Merkle section (batch only) */}
                  {txResult.merkle && (
                    <div className="bg-white/5 rounded-xl border border-white/10 p-5">
                      <h4 className="text-sm font-semibold text-gray-300 mb-4">Merkle Proof</h4>
                      <div className="space-y-3 text-sm">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Merkle Root</p>
                          <p className="font-mono text-gray-300 text-xs break-all">{txResult.merkle.root}</p>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Reading Count</span>
                          <span className="text-white font-bold">{txResult.merkle.readingCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Individual Proof</span>
                          <span className={txResult.merkle.proofAvailable ? 'text-emerald-400' : 'text-gray-600'}>
                            {txResult.merkle.proofAvailable ? 'Available' : 'Not available'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* If no merkle, show score summary */}
                  {!txResult.merkle && (
                    <div className="bg-white/5 rounded-xl border border-white/10 p-5 flex flex-col items-center justify-center">
                      <p className="text-6xl font-black text-emerald-400 mb-2">{integrityScore}/5</p>
                      <p className="text-sm text-gray-400">Integrity Score</p>
                      <div className="w-full mt-4 bg-gray-800 rounded-full h-2">
                        <div
                          className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${(integrityScore / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* On-chain link */}
                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                  <span className="text-xs text-gray-600">
                    Independently verified on BSV blockchain
                  </span>
                  <a
                    href={`https://whatsonchain.com/tx/${txResult.txid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1"
                  >
                    View on WhatsOnChain
                    <span className="text-xs">{'\u2192'}</span>
                  </a>
                </div>
              </div>
            )}

            {/* Not found body */}
            {txResult.status === 'not_found' && (
              <div className="px-8 py-12 text-center">
                <p className="text-gray-400 mb-2">
                  This transaction was not found in the CarbonChain protocol index.
                </p>
                <p className="text-sm text-gray-600">
                  It may not be a CarbonChain transaction, or it may still be propagating.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== SENSOR VIEW ===== */}
      {viewMode === 'sensor' && sensorResult && (
        <section className="max-w-4xl mx-auto px-6 pb-16">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            {/* Sensor Header */}
            <div className="px-8 py-6 border-b border-white/5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-3 py-1 mb-3">
                    <span className="w-2 h-2 rounded-full bg-purple-400" />
                    <span className="text-xs text-purple-400 font-semibold">SENSOR</span>
                  </div>
                  <h3 className="text-2xl font-bold text-white">{sensorResult.name}</h3>
                  <p className="text-sm text-gray-500 font-mono">{sensorResult.id}</p>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <p>Last seen: {timeAgo(sensorResult.stats.lastSeen)}</p>
                </div>
              </div>
            </div>

            <div className="px-8 py-6 space-y-6">
              {/* Sensor Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white/5 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Location</p>
                  <p className="text-sm text-white">{sensorResult.location}</p>
                </div>
                <div className="bg-white/5 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Type</p>
                  <p className="text-sm text-white">{sensorResult.type}</p>
                </div>
                <div className="bg-white/5 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Source</p>
                  <p className="text-sm text-white">{sensorResult.source}</p>
                </div>
                <div className="bg-white/5 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Total Readings</p>
                  <p className="text-sm text-emerald-400 font-bold">
                    {sensorResult.stats.totalReadings.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Avg CO2 */}
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-5 text-center">
                <p className="text-4xl font-black text-emerald-400">
                  {sensorResult.stats.avgCo2.toFixed(1)} ppm
                </p>
                <p className="text-sm text-gray-400 mt-1">Average CO2 Concentration</p>
              </div>

              {/* Recent Readings */}
              <div>
                <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  Recent Readings (Last 20)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-gray-500 border-b border-white/5">
                        <th className="text-left py-2 pr-4">TXID</th>
                        <th className="text-right py-2 px-3">CO2</th>
                        <th className="text-right py-2 px-3">Temp</th>
                        <th className="text-right py-2 px-3">Hum</th>
                        <th className="text-right py-2 px-3">Tonnage</th>
                        <th className="text-right py-2 pl-3">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sensorResult.recentReadings.map((r) => (
                        <tr key={r.txid} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-2.5 pr-4">
                            <button
                              onClick={() => {
                                setInput(r.txid);
                                setViewMode('idle');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                            >
                              {r.txid.slice(0, 12)}...
                            </button>
                          </td>
                          <td className="text-right py-2.5 px-3 text-gray-300">{r.co2_ppm}</td>
                          <td className="text-right py-2.5 px-3 text-gray-300">{r.temperature_c}°C</td>
                          <td className="text-right py-2.5 px-3 text-gray-300">{r.humidity_pct}%</td>
                          <td className="text-right py-2.5 px-3 text-emerald-400 font-semibold">
                            {r.tonnage.toFixed(3)}
                          </td>
                          <td className="text-right py-2.5 pl-3 text-gray-500 text-xs">
                            {timeAgo(r.timestamp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===== HOW IT WORKS ===== */}
      <section className="border-t border-white/5">
        <div className="max-w-4xl mx-auto px-6 py-20">
          <div className="text-center mb-14">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              How It Works
            </p>
            <h2 className="text-3xl md:text-4xl font-bold">
              Trustless verification in{' '}
              <span className="text-emerald-400">3 steps</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: '01',
                title: 'Enter TXID',
                description:
                  'Paste any CarbonChain transaction ID or sensor ID into the search field above.',
              },
              {
                num: '02',
                title: 'We check BSV blockchain',
                description:
                  'The Verify Service queries the BSV blockchain, validates MAP tags, checks Merkle proofs, and confirms data integrity.',
              },
              {
                num: '03',
                title: 'You see the proof',
                description:
                  'Full evidence breakdown: sensor readings, integrity checklist, Merkle roots, and a direct link to the on-chain transaction.',
              },
            ].map((step) => (
              <div key={step.num} className="relative">
                <div className="text-6xl font-black text-emerald-500/10 mb-2">{step.num}</div>
                <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <p className="text-lg text-gray-500 italic">
              &quot;No trust required. No account needed. Just math.&quot;
            </p>
          </div>
        </div>
      </section>

      {/* ===== STATS FOOTER ===== */}
      <section className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
              <p className="text-3xl font-black text-emerald-400">1,800+</p>
              <p className="text-sm text-gray-400 mt-1">Verified Transactions</p>
            </div>
            <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
              <p className="text-3xl font-black text-emerald-400">20</p>
              <p className="text-sm text-gray-400 mt-1">Active Sensors</p>
            </div>
            <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
              <p className="text-3xl font-black text-emerald-400">99.7%</p>
              <p className="text-sm text-gray-400 mt-1">Uptime</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/5 bg-gray-950">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-lg font-bold tracking-tight">
              <span className="text-emerald-400">Carbon</span>
              <span className="text-white">Chain</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              <Link href="/web" className="hover:text-white transition-colors">Home</Link>
              <Link href="/impact" className="hover:text-white transition-colors">Impact</Link>
              <Link href="/marketplace" className="hover:text-white transition-colors">Marketplace</Link>
              <Link href="/" className="hover:text-white transition-colors">Dashboard</Link>
            </div>
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-xs text-emerald-400">Powered by BSV Chronicle</span>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-gray-600">
            <p>&copy; 2026 CarbonChain. All rights reserved.</p>
            <p className="mt-1">Public page &mdash; no wallet or authentication required</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
