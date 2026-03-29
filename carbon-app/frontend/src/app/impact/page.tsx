'use client';

import { useState, useEffect, useRef } from 'react';

/**
 * Impact: Pagina publica de impacto global Carbon-Flow
 *
 * READ-ONLY — no requiere wallet ni autenticacion.
 * Diseñada para maxima accesibilidad y SEO.
 *
 * Contenido:
 *   1. Contador gigante de CO2 compensado (WebSocket live)
 *   2. Buscador de certificados por TXID
 *   3. Widget de salud de la red (TPS, fees, uptime)
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface OracleStats {
  totalTx: number;
  successTx: number;
  totalFees: number;
  totalTonnage: number;
  currentTps: number;
  avgTps: number;
  peakTps: number;
  uptime: number;
  sensors: number;
  feesByMethod: { mint: number; transfer: number; buy: number };
}

interface Certificate {
  version: string;
  certificateId: string;
  txid: string;
  tonnage: number;
  vintage: number;
  status: string;
  sensor: {
    deviceId: string;
    timestamp: number;
    readings: { co2_ppm: number; temperature_c: number; humidity_pct: number };
    location: { lat: number; lng: number };
  };
  sensorHash: string;
  merkleRoot: string;
  merkleProof: string[];
  merkleVerified: boolean;
  chronicleOpcodes: string[];
  blockHeight: number;
  confirmations: number;
  issuedAt: string;
  treasuryFee: number;
  signature: string;
}

const SENSOR_LOCATIONS: Record<string, string> = {
  'SENSOR-CO2-001': 'Madrid, Espana',
  'SENSOR-CO2-002': 'Amazonia, Brasil',
  'SENSOR-CO2-003': 'Singapur',
  'SENSOR-CO2-004': 'Londres, UK',
  'SENSOR-CO2-005': 'Sydney, Australia',
};

export default function ImpactPage() {
  const [stats, setStats] = useState<OracleStats | null>(null);
  const [connected, setConnected] = useState(false);
  const [searchTxid, setSearchTxid] = useState('');
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [certError, setCertError] = useState('');
  const [searching, setSearching] = useState(false);
  const statsRef = useRef<OracleStats | null>(null);

  // Buffer de stats a 10 FPS
  useEffect(() => {
    const interval = setInterval(() => {
      if (statsRef.current) {
        setStats(statsRef.current);
        statsRef.current = null;
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // WebSocket (read-only)
  useEffect(() => {
    let reconnect: ReturnType<typeof setTimeout>;
    function connect() {
      try {
        const ws = new WebSocket(WS_URL);
        ws.onopen = () => setConnected(true);
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg.type === 'stats') statsRef.current = msg.data;
          } catch { /* ignorar */ }
        };
        ws.onclose = () => {
          setConnected(false);
          reconnect = setTimeout(connect, 3000);
        };
        ws.onerror = () => ws.close();
      } catch {
        reconnect = setTimeout(connect, 5000);
      }
    }
    connect();
    return () => clearTimeout(reconnect);
  }, []);

  // Buscar certificado por TXID
  const handleSearch = async () => {
    if (!searchTxid.trim()) return;
    setSearching(true);
    setCertError('');
    setCertificate(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/verify/${searchTxid.trim()}`);
      const data = await res.json();

      if (res.ok && data.certificate) {
        setCertificate(data.certificate);
      } else {
        setCertError(data.message || 'Certificado no encontrado');
      }
    } catch {
      setCertError('No se pudo conectar con el oraculo. Verifica que este corriendo.');
    }

    setSearching(false);
  };

  const formatNumber = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Hero: Contador Gigante de CO2 */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/50 to-gray-950" />

        <div className="relative max-w-5xl mx-auto px-6 py-20 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
            <span className="text-sm text-emerald-400">
              {connected ? 'Datos en vivo desde BSV Blockchain' : 'Conectando...'}
            </span>
          </div>

          {/* Titulo */}
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-4">
            <span className="text-emerald-400">{formatNumber(stats?.totalTonnage || 0)}</span>
          </h1>
          <p className="text-2xl md:text-3xl text-gray-400 mb-2">
            Toneladas de CO<sub>2</sub> compensadas
          </p>
          <p className="text-sm text-gray-500">
            Verificado criptograficamente en Bitcoin SV (Protocolo Chronicle)
          </p>

          {/* Stats en vivo */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 max-w-3xl mx-auto">
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-3xl font-bold text-white">{stats?.currentTps || 0}</p>
              <p className="text-xs text-gray-500 mt-1">TPS Actual</p>
            </div>
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-3xl font-bold text-white">{(stats?.totalTx || 0).toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">Transacciones</p>
            </div>
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-3xl font-bold text-emerald-400">{(stats?.totalFees || 0).toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">Fees Generados (sats)</p>
            </div>
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-3xl font-bold text-white">{stats?.sensors || 5}</p>
              <p className="text-xs text-gray-500 mt-1">Sensores Activos</p>
            </div>
          </div>
        </div>
      </section>

      {/* Seccion: Buscador de Certificados */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold text-center mb-2">Verificar Certificado de Impacto</h2>
        <p className="text-center text-gray-500 mb-8">
          Pega un TXID para ver el certificado digital con datos tecnicos completos
        </p>

        {/* Barra de busqueda */}
        <div className="flex gap-3 max-w-2xl mx-auto">
          <input
            type="text"
            value={searchTxid}
            onChange={(e) => setSearchTxid(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Pega un TXID (ej: a1b2c3d4e5f6...)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 font-mono text-sm"
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className={`px-6 py-3 rounded-xl font-medium text-sm transition-all ${
              searching
                ? 'bg-gray-700 text-gray-400 cursor-wait'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            {searching ? 'Buscando...' : 'Verificar'}
          </button>
        </div>

        {/* Error */}
        {certError && (
          <div className="mt-4 max-w-2xl mx-auto bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm text-center">
            {certError}
          </div>
        )}

        {/* Certificado encontrado — Diploma Digital */}
        {certificate && (
          <div className="mt-8 max-w-3xl mx-auto">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl border border-emerald-500/20 overflow-hidden shadow-2xl shadow-emerald-500/5">
              {/* Header del diploma */}
              <div className="bg-emerald-600/10 px-8 py-6 border-b border-emerald-500/20 text-center">
                <p className="text-xs text-emerald-400 tracking-widest uppercase mb-1">Carbon-Flow Blockchain Certificate</p>
                <h3 className="text-2xl font-bold text-white">Certificado de Impacto Ambiental</h3>
                <p className="text-sm text-gray-400 mt-1 font-mono">{certificate.certificateId}</p>
              </div>

              {/* Contenido */}
              <div className="px-8 py-6 space-y-6">
                {/* Impacto */}
                <div className="text-center py-4">
                  <p className="text-5xl font-bold text-emerald-400">{certificate.tonnage.toFixed(3)}</p>
                  <p className="text-gray-400 mt-1">Toneladas de CO<sub>2</sub> compensadas</p>
                </div>

                {/* Grid de datos tecnicos */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-1">TXID</p>
                    <p className="text-sm font-mono text-white break-all">{certificate.txid}</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-1">Sensor</p>
                    <p className="text-sm text-white">{certificate.sensor.deviceId}</p>
                    <p className="text-xs text-gray-500">
                      {SENSOR_LOCATIONS[certificate.sensor.deviceId] || 'Ubicacion desconocida'}
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-1">Lecturas del Sensor</p>
                    <p className="text-sm text-white">
                      CO2: {certificate.sensor.readings.co2_ppm} ppm |{' '}
                      {certificate.sensor.readings.temperature_c}°C |{' '}
                      {certificate.sensor.readings.humidity_pct}% hum
                    </p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-1">Fecha de Emision</p>
                    <p className="text-sm text-white">
                      {new Date(certificate.issuedAt).toLocaleDateString('es-ES', {
                        year: 'numeric', month: 'long', day: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                {/* Verificacion criptografica */}
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    <p className="text-sm font-semibold text-emerald-400">Verificacion Criptografica</p>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Merkle Root</span>
                      <span className="font-mono text-gray-300">{certificate.merkleRoot.slice(0, 24)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Sensor Hash</span>
                      <span className="font-mono text-gray-300">{certificate.sensorHash.slice(0, 24)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Firma</span>
                      <span className="font-mono text-gray-300">{certificate.signature.slice(0, 24)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Bloque</span>
                      <span className="text-gray-300">#{certificate.blockHeight} ({certificate.confirmations} conf.)</span>
                    </div>
                  </div>
                </div>

                {/* Opcodes Chronicle */}
                <div className="bg-white/5 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-2">Opcodes de Chronicle utilizados</p>
                  <div className="flex flex-wrap gap-2">
                    {certificate.chronicleOpcodes.map((op, i) => (
                      <span key={i} className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-md font-mono">
                        {op.split(' — ')[0]}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Fee + Red */}
                <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-white/5">
                  <span>Fee Treasury: {certificate.treasuryFee} sats | Red: BSV TestNet</span>
                  <a
                    href={`https://test.whatsonchain.com/tx/${certificate.txid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:underline"
                  >
                    Ver en WhatsOnChain
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Seccion: Salud de la Red */}
      <section className="max-w-4xl mx-auto px-6 py-16 border-t border-white/5">
        <h2 className="text-2xl font-bold text-center mb-2">Salud de la Red</h2>
        <p className="text-center text-gray-500 mb-8">
          Carbon-Flow es autosuficiente: las comisiones cubren los costos operativos
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Rendimiento */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
            <h3 className="text-sm font-semibold text-gray-400 mb-4">Rendimiento</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">TPS actual</span>
                <span className={`font-bold ${(stats?.currentTps || 0) >= 60 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                  {stats?.currentTps || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">TPS promedio</span>
                <span className="text-white">{stats?.avgTps || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">TPS pico</span>
                <span className="text-white">{stats?.peakTps || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Objetivo</span>
                <span className="text-emerald-400">60+</span>
              </div>
            </div>
          </div>

          {/* Economia */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
            <h3 className="text-sm font-semibold text-gray-400 mb-4">Economia</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Fees totales</span>
                <span className="text-emerald-400 font-bold">{(stats?.totalFees || 0).toLocaleString()} sats</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Mint (1%)</span>
                <span className="text-white">{(stats?.feesByMethod?.mint || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Transfer (0.5%)</span>
                <span className="text-white">{(stats?.feesByMethod?.transfer || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Buy (1%)</span>
                <span className="text-white">{(stats?.feesByMethod?.buy || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Impacto */}
          <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
            <h3 className="text-sm font-semibold text-gray-400 mb-4">Impacto Global</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">CO2 total</span>
                <span className="text-emerald-400 font-bold">{formatNumber(stats?.totalTonnage || 0)} ton</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">TX procesadas</span>
                <span className="text-white">{(stats?.totalTx || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tasa exito</span>
                <span className="text-white">
                  {stats && stats.totalTx > 0
                    ? `${((stats.successTx / stats.totalTx) * 100).toFixed(1)}%`
                    : '---'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Uptime</span>
                <span className="text-white">{stats?.uptime || 0}s</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-xs text-gray-600">
        <p>Carbon-Flow v1.0.0 | Protocolo Chronicle (BSV) | Datos verificados on-chain</p>
        <p className="mt-1">Pagina publica — no requiere wallet ni autenticacion</p>
      </footer>
    </div>
  );
}
