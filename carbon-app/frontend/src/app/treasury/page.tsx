'use client';

import { useState, useEffect, useRef } from 'react';
import Header from '@/components/Header';

/**
 * Treasury: Dashboard privado del administrador.
 *
 * Muestra:
 *   - ROI acumulado (total fees recaudados)
 *   - Desglose de comisiones por metodo (mint, transfer, buy)
 *   - Balance actual del Treasury Wallet
 *   - Historial de fees en tiempo real
 *   - Boton de Withdraw (retirar fondos)
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const TREASURY_ADDRESS = process.env.NEXT_PUBLIC_TREASURY_ADDRESS
  || 'msdA7FYLACuoN8kaTGWe2GBdHqzjiJJiAG';

interface OracleStats {
  totalTx: number;
  successTx: number;
  totalFees: number;
  totalTonnage: number;
  currentTps: number;
  avgTps: number;
  peakTps: number;
  uptime: number;
  feesByMethod: { mint: number; transfer: number; buy: number };
}

interface FeeHistoryEntry {
  timestamp: number;
  fees: number;
  method: string;
}

export default function Treasury() {
  const [stats, setStats] = useState<OracleStats | null>(null);
  const [connected, setConnected] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [feeHistory, setFeeHistory] = useState<FeeHistoryEntry[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const statsRef = useRef<OracleStats | null>(null);

  // Actualizar a 10 FPS (buffer)
  useEffect(() => {
    const interval = setInterval(() => {
      if (statsRef.current) {
        setStats(statsRef.current);
        statsRef.current = null;
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // WebSocket
  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function connect() {
      try {
        const ws = new WebSocket(WS_URL);
        ws.onopen = () => setConnected(true);
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'stats') {
              statsRef.current = msg.data;
            }
            if (msg.type === 'batch' || msg.type === 'tx') {
              const txs = msg.type === 'batch' ? msg.data : [msg.data];
              const newEntries: FeeHistoryEntry[] = txs
                .filter((t: any) => t.status === 'minted')
                .map((t: any) => ({
                  timestamp: t.timestamp,
                  fees: t.fee,
                  method: t.method || 'mint',
                }));
              if (newEntries.length > 0) {
                setFeeHistory((prev) => [...newEntries, ...prev].slice(0, 20));
              }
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

  // Simular retiro
  const handleWithdraw = async () => {
    setWithdrawing(true);
    await new Promise((r) => setTimeout(r, 2000));
    setWithdrawing(false);
    alert(
      `Retiro simulado exitoso!\n\n` +
      `Monto: ${stats?.totalFees?.toLocaleString() || 0} sats\n` +
      `Destino: ${TREASURY_ADDRESS}\n\n` +
      `En produccion, esto crearia una TX P2PKH real.`
    );
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('es-ES', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

  // Calcular porcentajes de fees por metodo
  const totalMethodFees = stats
    ? stats.feesByMethod.mint + stats.feesByMethod.transfer + stats.feesByMethod.buy
    : 0;
  const pctMint = totalMethodFees > 0
    ? Math.round((stats!.feesByMethod.mint / totalMethodFees) * 100) : 0;
  const pctTransfer = totalMethodFees > 0
    ? Math.round((stats!.feesByMethod.transfer / totalMethodFees) * 100) : 0;
  const pctBuy = totalMethodFees > 0
    ? Math.round((stats!.feesByMethod.buy / totalMethodFees) * 100) : 0;

  return (
    <div>
      <Header title="Treasury Dashboard" />

      <div className="p-6 space-y-6">
        {/* Indicador de conexion */}
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
          connected ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-400'
          }`} />
          {connected ? 'Conectado al oraculo' : 'Desconectado'}
        </div>

        {/* ROI Principal */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">ROI Acumulado (Total Fees)</p>
              <p className="text-4xl font-bold text-gray-900 mt-1">
                {(stats?.totalFees || 0).toLocaleString()}
                <span className="text-lg text-gray-500 ml-2">sats</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">
                ~{((stats?.totalFees || 0) / 100_000_000).toFixed(8)} BSV
              </p>
            </div>
            <button
              onClick={handleWithdraw}
              disabled={withdrawing || !stats || stats.totalFees === 0}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                withdrawing
                  ? 'bg-gray-200 text-gray-500 cursor-wait'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]'
              }`}
            >
              {withdrawing ? 'Procesando...' : 'Withdraw'}
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4 text-xs text-gray-500">
            <span>Treasury: <code className="font-mono">{TREASURY_ADDRESS}</code></span>
            <span>|</span>
            <span>TX exitosas: {stats?.successTx?.toLocaleString() || 0}</span>
          </div>
        </div>

        {/* Grid de stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Desglose por metodo */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 md:col-span-2">
            <h3 className="font-semibold text-gray-900 mb-4">Desglose de Comisiones</h3>
            <div className="space-y-4">
              {/* Mint */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Mint (1%)</span>
                  <span className="font-semibold text-gray-900">
                    {(stats?.feesByMethod.mint || 0).toLocaleString()} sats
                    <span className="text-gray-400 font-normal ml-2">{pctMint}%</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-emerald-500 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${pctMint}%` }}
                  />
                </div>
              </div>

              {/* Transfer */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Transfer (0.5%)</span>
                  <span className="font-semibold text-gray-900">
                    {(stats?.feesByMethod.transfer || 0).toLocaleString()} sats
                    <span className="text-gray-400 font-normal ml-2">{pctTransfer}%</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-blue-500 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${pctTransfer}%` }}
                  />
                </div>
              </div>

              {/* Buy */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Buy (1%)</span>
                  <span className="font-semibold text-gray-900">
                    {(stats?.feesByMethod.buy || 0).toLocaleString()} sats
                    <span className="text-gray-400 font-normal ml-2">{pctBuy}%</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-purple-500 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${pctBuy}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Metricas clave */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-xs text-gray-500">TPS Actual</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.currentTps || 0}</p>
              <p className="text-xs text-gray-400">Peak: {stats?.peakTps || 0} | Avg: {stats?.avgTps || 0}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-xs text-gray-500">CO2 Compensado</p>
              <p className="text-2xl font-bold text-emerald-600">{stats?.totalTonnage?.toFixed(2) || '0.00'}</p>
              <p className="text-xs text-gray-400">toneladas</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <p className="text-xs text-gray-500">Uptime</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.uptime || 0}s</p>
              <p className="text-xs text-gray-400">{stats?.totalTx?.toLocaleString() || 0} TX procesadas</p>
            </div>
          </div>
        </div>

        {/* Historial de fees recientes */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900">Historial de Fees</h3>
          </div>
          <div className="divide-y divide-gray-50">
            {feeHistory.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-gray-500">
                Esperando fees del oraculo...
              </div>
            ) : (
              feeHistory.map((entry, i) => (
                <div key={`${entry.timestamp}-${i}`} className="px-6 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                      entry.method === 'mint' ? 'bg-emerald-50 text-emerald-700' :
                      entry.method === 'transfer' ? 'bg-blue-50 text-blue-700' :
                      'bg-purple-50 text-purple-700'
                    }`}>
                      {entry.method}
                    </span>
                    <span className="text-sm text-gray-600">{formatTime(entry.timestamp)}</span>
                  </div>
                  <span className="text-sm font-semibold text-emerald-600">+{entry.fees} sats</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
