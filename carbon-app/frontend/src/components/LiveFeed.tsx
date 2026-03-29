'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * LiveFeed v2.0: Feed en vivo con Buffer de UI (10 FPS)
 *
 * OPTIMIZACION:
 *   - Buffer de TXs: acumula TXs y renderiza en batch cada 100ms
 *   - A 60+ TPS, el navegador recibe ~6 TXs por render (no 60)
 *   - Virtualiza: solo muestra las ultimas 10 TXs visibles
 *   - WebSocket con reconexion automatica
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const RENDER_INTERVAL_MS = 100; // 10 FPS — suficiente para percepcion humana
const MAX_VISIBLE = 10;

interface SimulatedTx {
  txid: string;
  blockHeight: number;
  timestamp: number;
  sensor: string;
  tonnage: number;
  fee: number;
  status: 'minted' | 'confirmed' | 'failed';
  method: 'mint' | 'transfer' | 'buy';
  sensorData: {
    deviceId: string;
    readings: { co2_ppm: number; temperature_c: number; humidity_pct: number };
    location: { lat: number; lng: number };
  };
}

interface OracleStats {
  totalTx: number;
  successTx: number;
  failedTx: number;
  currentTps: number;
  avgTps: number;
  peakTps: number;
  totalFees: number;
  totalTonnage: number;
  uptime: number;
  sensors: number;
  feesByMethod: { mint: number; transfer: number; buy: number };
}

const SENSOR_NAMES: Record<string, string> = {
  'SENSOR-CO2-001': 'Madrid',
  'SENSOR-CO2-002': 'Amazonia',
  'SENSOR-CO2-003': 'Singapur',
  'SENSOR-CO2-004': 'Londres',
  'SENSOR-CO2-005': 'Sydney',
};

const METHOD_LABELS: Record<string, string> = {
  mint: 'Mint',
  transfer: 'Transfer',
  buy: 'Buy',
};

export default function LiveFeed() {
  const [transactions, setTransactions] = useState<SimulatedTx[]>([]);
  const [stats, setStats] = useState<OracleStats | null>(null);
  const [connected, setConnected] = useState(false);

  // Buffer: acumula TXs entre renders
  const txBufferRef = useRef<SimulatedTx[]>([]);
  const statsBufferRef = useRef<OracleStats | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Flush del buffer cada 100ms (10 FPS)
  useEffect(() => {
    const interval = setInterval(() => {
      // Solo renderizar si hay datos nuevos
      if (txBufferRef.current.length > 0) {
        setTransactions((prev) => {
          const merged = [...txBufferRef.current, ...prev].slice(0, MAX_VISIBLE);
          txBufferRef.current = []; // Vaciar buffer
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

  // WebSocket con reconexion
  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function connect() {
      try {
        const ws = new WebSocket(WS_URL);

        ws.onopen = () => setConnected(true);

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);

            if (msg.type === 'tx') {
              // TX individual: agregar al buffer (no renderizar aun)
              txBufferRef.current.unshift(msg.data);
            }
            if (msg.type === 'batch') {
              // Batch de TXs: agregar todas al buffer
              txBufferRef.current.unshift(...msg.data);
            }
            if (msg.type === 'stats') {
              statsBufferRef.current = msg.data;
            }
            if (msg.type === 'history') {
              txBufferRef.current = msg.data.slice(0, MAX_VISIBLE);
            }
          } catch { /* ignorar */ }
        };

        ws.onclose = () => {
          setConnected(false);
          reconnectTimer = setTimeout(connect, 3000);
        };

        ws.onerror = () => ws.close();
        wsRef.current = ws;
      } catch {
        reconnectTimer = setTimeout(connect, 5000);
      }
    }

    connect();
    return () => {
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('es-ES', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

  const truncTxid = (txid: string) => `${txid.slice(0, 8)}...${txid.slice(-6)}`;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Cabecera */}
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-gray-900">Live Feed</h3>
          {stats && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              {stats.totalTx.toLocaleString()} TX
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {stats && (
            <span className={`text-sm font-bold ${
              stats.currentTps >= 60 ? 'text-emerald-600' :
              stats.currentTps >= 30 ? 'text-yellow-600' : 'text-gray-500'
            }`}>
              {stats.currentTps} TPS
              {stats.peakTps > 0 && (
                <span className="text-xs font-normal text-gray-400 ml-1">
                  (peak: {stats.peakTps})
                </span>
              )}
            </span>
          )}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            connected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              connected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
            }`} />
            {connected ? 'En vivo' : 'Desconectado'}
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {stats && stats.totalTx > 0 && (
        <div className="px-6 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-6 text-xs text-gray-600">
          <span>Fees: <strong className="text-gray-900">{stats.totalFees.toLocaleString()} sats</strong></span>
          <span>CO2: <strong className="text-gray-900">{stats.totalTonnage.toFixed(2)} ton</strong></span>
          <span>TPS avg: <strong className="text-gray-900">{stats.avgTps}</strong></span>
          <span>Uptime: <strong className="text-gray-900">{stats.uptime}s</strong></span>
        </div>
      )}

      {/* Lista de transacciones */}
      <div className="divide-y divide-gray-50">
        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-gray-500">
              {connected
                ? 'Esperando transacciones del oraculo...'
                : 'Oraculo desconectado. Ejecuta: cd oracle && npm run sim'}
            </p>
          </div>
        ) : (
          transactions.map((tx, i) => (
            <div
              key={tx.txid}
              className={`px-6 py-2.5 flex items-center justify-between hover:bg-gray-50 transition-colors ${
                i === 0 ? 'bg-emerald-50/30' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  tx.status === 'minted' ? 'bg-emerald-500' : 'bg-red-500'
                }`} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">
                      {SENSOR_NAMES[tx.sensor] || tx.sensor}
                    </span>
                    <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
                      {METHOD_LABELS[tx.method] || tx.method}
                    </span>
                    <span className="text-xs text-gray-400 font-mono truncate">
                      {truncTxid(tx.txid)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span>{tx.sensorData.readings.co2_ppm} ppm</span>
                    <span>{tx.sensorData.readings.temperature_c}°C</span>
                    <span>{formatTime(tx.timestamp)}</span>
                  </div>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-4">
                <p className="text-sm font-semibold text-emerald-600">+{tx.tonnage.toFixed(3)} ton</p>
                <p className="text-xs text-gray-400">Fee: {tx.fee} sats</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
