'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * /fuel — Fuel the Chain: Community Funding Dashboard
 *
 * PUBLIC — no auth, no sidebar. Standalone landing page.
 *
 * Designed for NON-TECHNICAL donors.
 * No Merkle trees. No UTXOs. No jargon.
 * Just: "Your money → real environmental transactions → proof."
 */

const WS_URL = process.env.NEXT_PUBLIC_FUEL_WS_URL || 'ws://localhost:8011';
const API_URL = process.env.NEXT_PUBLIC_FUEL_API_URL || 'http://localhost:8011';

// -----------------------------------------------------------
// Types
// -----------------------------------------------------------

interface FuelStats {
  totalDonors: number;
  activeDonors: number;
  depletedDonors: number;
  totalDepositedSats: number;
  totalSpentSats: number;
  totalTxsGenerated: number;
  totalCo2Recorded: number;
  fuelEfficiency: number;
  fuelRateTps: number;
  uptimeMs: number;
}

interface DonorSummary {
  depositTxid: string;
  alias: string | null;
  amountSats: number;
  satsSpent: number;
  txsGenerated: number;
  co2Recorded: number;
  citiesMonitored: string[];
  status: 'active' | 'depleted' | 'pending';
  depositedAt: number;
  txidCount: number;
}

interface AddressInfo {
  address: string;
  network: string;
  costPerTx: number;
  feeRate: number;
  minDeposit: number;
}

interface Certificate {
  certificateId: string;
  donor: { depositTxid: string; alias: string | null; depositAmount: number };
  spend: { totalSatsSpent: number; txCount: number; costPerTx: number; efficiency: string; satsRemaining: number; sampleTxids: string[] };
  impact: { co2TonsRecorded: number; sensorsUsed: string[]; citiesMonitored: string[] };
  proof: { merkleRoot: string; txidCount: number };
  summary: { headline: string; detail: string; shareText: string };
  verify: { depositUrl: string; explorerBaseUrl: string };
}

// -----------------------------------------------------------
// Helpers
// -----------------------------------------------------------

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function formatSats(sats: number): string {
  if (sats >= 100_000_000) return (sats / 100_000_000).toFixed(4) + ' BSV';
  if (sats >= 1_000_000) return (sats / 1_000_000).toFixed(2) + 'M sats';
  if (sats >= 1_000) return (sats / 1_000).toFixed(1) + 'K sats';
  return sats.toLocaleString() + ' sats';
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

// -----------------------------------------------------------
// Components
// -----------------------------------------------------------

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6">
      <p className="text-gray-400 text-sm">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
  );
}

function DonorRow({ donor }: { donor: DonorSummary }) {
  const pct = donor.amountSats > 0 ? (donor.satsSpent / donor.amountSats) * 100 : 0;
  const name = donor.alias || donor.depositTxid.slice(0, 8) + '...' + donor.depositTxid.slice(-4);
  const statusColor = donor.status === 'active' ? 'bg-emerald-500' : 'bg-gray-500';

  return (
    <div className="flex items-center gap-4 py-3 border-b border-gray-800/50 last:border-0">
      <div className={`w-2 h-2 rounded-full ${statusColor}`} />
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-mono truncate">{name}</p>
        <p className="text-gray-500 text-xs">{timeAgo(donor.depositedAt)}</p>
      </div>
      <div className="text-right">
        <p className="text-emerald-400 text-sm font-bold">{formatNumber(donor.txsGenerated)} TXs</p>
        <p className="text-gray-500 text-xs">{donor.co2Recorded.toFixed(1)} ton CO2</p>
      </div>
      <div className="w-20">
        <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
        <p className="text-gray-600 text-[10px] text-right mt-0.5">{pct.toFixed(0)}%</p>
      </div>
    </div>
  );
}

// -----------------------------------------------------------
// Main Page
// -----------------------------------------------------------

export default function FuelPage() {
  const [stats, setStats] = useState<FuelStats | null>(null);
  const [donors, setDonors] = useState<DonorSummary[]>([]);
  const [addressInfo, setAddressInfo] = useState<AddressInfo | null>(null);
  const [connected, setConnected] = useState(false);
  const [searchTxid, setSearchTxid] = useState('');
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const [copied, setCopied] = useState(false);

  const statsRef = useRef<FuelStats | null>(null);

  // Fetch initial data (client-only)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    fetch(`${API_URL}/api/fuel/stats`).then(r => r.json()).then(setStats).catch(() => {});
    fetch(`${API_URL}/api/fuel/donors`).then(r => r.json()).then(d => setDonors(d.donors || [])).catch(() => {});
    fetch(`${API_URL}/api/fuel/address`).then(r => r.json()).then(setAddressInfo).catch(() => {});
  }, []);

  // WebSocket for real-time updates (client-only)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function connect() {
      try {
        ws = new WebSocket(WS_URL);
        ws.onopen = () => setConnected(true);
        ws.onclose = () => {
          setConnected(false);
          reconnectTimer = setTimeout(connect, 5000);
        };
        ws.onerror = () => {};
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data as string);
            if (msg.type === 'fuel_stats') statsRef.current = msg.data;
            if (msg.type === 'fuel_deposit') {
              fetch(`${API_URL}/api/fuel/donors`).then(r => r.json()).then(d => setDonors(d.donors || [])).catch(() => {});
            }
          } catch {}
        };
      } catch {}
    }

    connect();

    // 10 FPS buffer
    const flush = setInterval(() => {
      if (statsRef.current) {
        setStats(statsRef.current);
        statsRef.current = null;
      }
    }, 100);

    return () => {
      clearInterval(flush);
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  // Search / Verify
  const handleVerify = useCallback(async () => {
    const txid = searchTxid.trim();
    if (!txid || txid.length !== 64) {
      setSearchError('Introduce un TXID valido (64 caracteres hex)');
      return;
    }

    setSearching(true);
    setSearchError('');
    setCertificate(null);

    try {
      const res = await fetch(`${API_URL}/api/fuel/verify/${txid}`);
      if (!res.ok) {
        setSearchError('Deposito no encontrado. Verifica el TXID.');
        return;
      }
      const data = await res.json();
      setCertificate(data.certificate);
    } catch {
      setSearchError('Error de conexion. Intenta de nuevo.');
    } finally {
      setSearching(false);
    }
  }, [searchTxid]);

  const copyAddress = useCallback(() => {
    if (addressInfo?.address) {
      navigator.clipboard.writeText(addressInfo.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [addressInfo]);

  const costPerTx = addressInfo?.costPerTx || 20;
  const feeRate = addressInfo?.feeRate || 0.105;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">&#9981;</span>
            <div>
              <h1 className="text-lg font-bold text-white">Fuel the Chain</h1>
              <p className="text-xs text-gray-500">by Carbonchain</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-xs text-gray-500">{connected ? 'En vivo' : 'Desconectado'}</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">

        {/* Hero */}
        <section className="text-center space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">
            Deposita BSV.<br />
            <span className="text-emerald-400">Genera datos ambientales reales.</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Cada satoshi se convierte en una transaccion verificable con datos ambientales reales.
            Prueba criptografica de cada centavo gastado.
          </p>
          <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
            <span>{costPerTx} sats/TX</span>
            <span>|</span>
            <span>{feeRate} sat/byte</span>
            <span>|</span>
            <span>Fee minimo de la red</span>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Transacciones Generadas"
            value={formatNumber(stats?.totalTxsGenerated || 0)}
            sub="verificables on-chain"
            color="text-emerald-400"
          />
          <StatCard
            label="CO2 Registrado"
            value={`${(stats?.totalCo2Recorded || 0).toFixed(1)} ton`}
            sub="datos ambientales reales"
            color="text-blue-400"
          />
          <StatCard
            label="Combustible Total"
            value={formatSats(stats?.totalDepositedSats || 0)}
            sub={`${stats?.totalDonors || 0} donantes`}
            color="text-yellow-400"
          />
          <StatCard
            label="Eficiencia"
            value={`${(stats?.fuelEfficiency || 0).toFixed(0)}%`}
            sub="depositos → TXs reales"
            color="text-purple-400"
          />
        </section>

        {/* Deposit Section */}
        <section className="bg-gray-900/30 border border-gray-800 rounded-2xl p-8">
          <h3 className="text-xl font-bold mb-4">Depositar</h3>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Address */}
            <div className="space-y-4">
              <p className="text-gray-400 text-sm">
                Envia BSV a esta direccion. Tu deposito se convertira en transacciones
                ambientales verificables en la blockchain.
              </p>
              {addressInfo ? (
                <div className="bg-black border border-gray-700 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-2">Direccion de deposito ({addressInfo.network})</p>
                  <p className="font-mono text-sm text-emerald-400 break-all">{addressInfo.address}</p>
                  <button
                    onClick={copyAddress}
                    className="mt-3 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded text-sm transition-colors"
                  >
                    {copied ? 'Copiado!' : 'Copiar direccion'}
                  </button>
                </div>
              ) : (
                <div className="bg-black border border-gray-700 rounded-lg p-4 animate-pulse">
                  <div className="h-4 bg-gray-800 rounded w-3/4" />
                </div>
              )}
              <p className="text-gray-600 text-xs">
                Min: {(addressInfo?.minDeposit || 546).toLocaleString()} sats |
                Cada TX cuesta {costPerTx} sats
              </p>
            </div>

            {/* Calculator */}
            <div className="space-y-3">
              <p className="text-gray-400 text-sm font-medium">Tu deposito genera:</p>
              <div className="space-y-2 text-sm">
                {[
                  { sats: 10_000, label: '10K sats' },
                  { sats: 100_000, label: '100K sats' },
                  { sats: 1_000_000, label: '1M sats' },
                  { sats: 50_000_000, label: '0.5 BSV' },
                  { sats: 100_000_000, label: '1 BSV' },
                ].map(({ sats, label }) => {
                  const txs = Math.floor(sats * 0.96 / costPerTx);
                  return (
                    <div key={sats} className="flex justify-between py-1.5 border-b border-gray-800/50">
                      <span className="text-gray-400">{label}</span>
                      <span className="text-emerald-400 font-bold">{formatNumber(txs)} TXs</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Donors */}
        <section className="bg-gray-900/30 border border-gray-800 rounded-2xl p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Donantes</h3>
            <span className="text-xs text-gray-500">
              {stats?.activeDonors || 0} activos / {stats?.totalDonors || 0} total
            </span>
          </div>
          {donors.length > 0 ? (
            <div className="divide-y divide-gray-800/50">
              {donors.map((d) => (
                <DonorRow key={d.depositTxid} donor={d} />
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-center py-8">
              Se el primero en depositar y aparecer aqui.
            </p>
          )}
        </section>

        {/* Verify Section */}
        <section className="bg-gray-900/30 border border-gray-800 rounded-2xl p-8">
          <h3 className="text-xl font-bold mb-4">Verificar tu Deposito</h3>
          <p className="text-gray-400 text-sm mb-4">
            Introduce el TXID de tu deposito para ver cuantas transacciones
            genero y descargar tu certificado.
          </p>

          <div className="flex gap-3">
            <input
              type="text"
              value={searchTxid}
              onChange={(e) => setSearchTxid(e.target.value)}
              placeholder="TXID del deposito (64 hex)"
              className="flex-1 bg-black border border-gray-700 rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-gray-600 focus:border-emerald-500 focus:outline-none"
              onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
            />
            <button
              onClick={handleVerify}
              disabled={searching}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 rounded-lg text-sm font-medium transition-colors"
            >
              {searching ? '...' : 'Verificar'}
            </button>
          </div>

          {searchError && (
            <p className="text-red-400 text-sm mt-3">{searchError}</p>
          )}

          {/* Certificate Display */}
          {certificate && (
            <div className="mt-6 bg-black border border-emerald-800/50 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-400">
                <span className="text-xl">&#10004;</span>
                <span className="font-bold">Deposito Verificado</span>
              </div>

              <h4 className="text-2xl font-bold text-white">
                {certificate.summary.headline}
              </h4>
              <p className="text-gray-400">{certificate.summary.detail}</p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Depositado</p>
                  <p className="text-white font-bold">{formatSats(certificate.donor.depositAmount)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Gastado</p>
                  <p className="text-emerald-400 font-bold">{formatSats(certificate.spend.totalSatsSpent)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Coste/TX</p>
                  <p className="text-white font-bold">{certificate.spend.costPerTx} sats</p>
                </div>
                <div>
                  <p className="text-gray-500">Eficiencia</p>
                  <p className="text-purple-400 font-bold">{certificate.spend.efficiency}</p>
                </div>
              </div>

              {/* Impact */}
              <div className="border-t border-gray-800 pt-4">
                <p className="text-gray-500 text-xs mb-2">Impacto ambiental</p>
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-1 bg-emerald-900/30 border border-emerald-800/50 rounded text-xs text-emerald-400">
                    {certificate.impact.co2TonsRecorded.toFixed(1)} ton CO2
                  </span>
                  {certificate.impact.citiesMonitored.map(city => (
                    <span key={city} className="px-2 py-1 bg-blue-900/30 border border-blue-800/50 rounded text-xs text-blue-400">
                      {city}
                    </span>
                  ))}
                  {certificate.impact.sensorsUsed.map(s => (
                    <span key={s} className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-gray-400">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sample TXIDs */}
              {certificate.spend.sampleTxids.length > 0 && (
                <div className="border-t border-gray-800 pt-4">
                  <p className="text-gray-500 text-xs mb-2">
                    TXs de muestra ({certificate.proof.txidCount} total) — clic para verificar en blockchain
                  </p>
                  <div className="space-y-1">
                    {certificate.spend.sampleTxids.map(txid => (
                      <a
                        key={txid}
                        href={`${certificate.verify.explorerBaseUrl}/${txid}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block font-mono text-xs text-emerald-400 hover:text-emerald-300 truncate"
                      >
                        {txid}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Proof */}
              <div className="border-t border-gray-800 pt-4 flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-xs">Merkle Root</p>
                  <p className="font-mono text-xs text-gray-400 truncate max-w-xs">
                    {certificate.proof.merkleRoot}
                  </p>
                </div>
                <a
                  href={`${API_URL}/api/fuel/certificate/${certificate.donor.depositTxid}`}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm transition-colors"
                  download
                >
                  Descargar Certificado
                </a>
              </div>
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="text-center space-y-8 py-8">
          <h3 className="text-2xl font-bold">Como funciona</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="text-4xl">1</div>
              <h4 className="font-bold text-white">Deposita BSV</h4>
              <p className="text-gray-500 text-sm">
                Envia cualquier cantidad a la direccion de deposito.
                Desde 546 sats hasta 1 BSV.
              </p>
            </div>
            <div className="space-y-3">
              <div className="text-4xl">2</div>
              <h4 className="font-bold text-white">Genera transacciones</h4>
              <p className="text-gray-500 text-sm">
                Tu deposito se convierte en transacciones reales con datos
                ambientales de sensores en ciudades de todo el mundo.
              </p>
            </div>
            <div className="space-y-3">
              <div className="text-4xl">3</div>
              <h4 className="font-bold text-white">Verifica todo</h4>
              <p className="text-gray-500 text-sm">
                Cada transaccion es verificable en la blockchain de BSV.
                Descarga tu certificado con prueba criptografica.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-gray-800 pt-8 pb-12 text-center">
          <p className="text-gray-600 text-xs">
            Cada transaccion lleva el tag <code className="text-emerald-600">app=carbonchain</code> y
            es verificable en cualquier explorador BSV.
          </p>
          <p className="text-gray-700 text-xs mt-2">
            Fee rate: {feeRate} sat/byte | Coste/TX: {costPerTx} sats | Siempre el minimo posible.
          </p>
        </footer>
      </main>
    </div>
  );
}
