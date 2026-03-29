'use client';

import { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../i18n/context';

const API_URL = process.env.NEXT_PUBLIC_FUEL_API_URL || '';

interface FuelStats {
  totalDonors: number;
  totalDepositedSats: number;
  totalSpentSats: number;
  totalTxsGenerated: number;
  totalCo2Recorded: number;
  fuelEfficiency: number;
  activeDonors: number;
}

interface DonorSummary {
  depositTxid: string;
  alias: string | null;
  amountSats: number;
  satsSpent: number;
  txsGenerated: number;
  co2Recorded: number;
  status: 'active' | 'depleted' | 'pending';
  depositedAt: number;
}

interface AddressInfo {
  address: string;
  network: string;
  costPerTx: number;
  minDeposit: number;
}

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

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">{label}</p>
      <p className={`text-3xl font-black ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-600 mt-1.5">{sub}</p>}
    </div>
  );
}

export default function TabFuel() {
  const { t } = useI18n();
  const DEMO_STATS: FuelStats = {
    totalDonors: 3,
    totalDepositedSats: 50_000_000,
    totalSpentSats: 38_400_000,
    totalTxsGenerated: 1_843_200,
    totalCo2Recorded: 142.7,
    fuelEfficiency: 96,
    activeDonors: 2,
  };

  const DEMO_DONORS: DonorSummary[] = [
    { depositTxid: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2', alias: 'To carbon chain (L)', amountSats: 50_000_000, satsSpent: 38_400_000, txsGenerated: 1_843_200, co2Recorded: 142.7, status: 'active', depositedAt: Date.now() - 86_400_000 * 3 },
    { depositTxid: 'b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3', alias: null, amountSats: 5_000_000, satsSpent: 5_000_000, txsGenerated: 240_000, co2Recorded: 18.5, status: 'depleted', depositedAt: Date.now() - 86_400_000 * 7 },
  ];

  const DEMO_ADDRESS: AddressInfo | null = null;

  const [stats, setStats] = useState<FuelStats | null>(null);
  const [donors, setDonors] = useState<DonorSummary[]>([]);
  const [addressInfo, setAddressInfo] = useState<AddressInfo | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (API_URL) {
      Promise.all([
        fetch(`${API_URL}/api/fuel/stats`).then(r => r.json()).catch(() => null),
        fetch(`${API_URL}/api/fuel/donors`).then(r => r.json()).catch(() => null),
        fetch(`${API_URL}/api/fuel/address`).then(r => r.json()).catch(() => null),
      ]).then(([s, d, a]) => {
        setStats(s || DEMO_STATS);
        setDonors(d?.donors || DEMO_DONORS);
        setAddressInfo(a || null);
      });
    } else {
      setStats(DEMO_STATS);
      setDonors(DEMO_DONORS);
      setAddressInfo(null);
    }
  }, []);

  const copyAddress = useCallback(() => {
    if (addressInfo?.address) {
      navigator.clipboard.writeText(addressInfo.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [addressInfo]);

  const costPerTx = addressInfo?.costPerTx || 20;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-black">{t('fuel.title')}</h2>
        <p className="text-gray-400 mt-3 max-w-lg mx-auto text-sm leading-relaxed">
          {t('fuel.subtitle')}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t('fuel.txGenerated')} value={formatNumber(stats?.totalTxsGenerated || 0)} sub={t('fuel.txGeneratedSub')} color="text-emerald-400" />
        <StatCard label={t('fuel.co2Recorded')} value={`${(stats?.totalCo2Recorded || 0).toFixed(1)} ton`} sub={t('fuel.co2RecordedSub')} color="text-blue-400" />
        <StatCard label={t('fuel.totalFuel')} value={formatSats(stats?.totalDepositedSats || 0)} sub={`${stats?.totalDonors || 0} ${t('fuel.donors')}`} color="text-yellow-400" />
        <StatCard label={t('fuel.efficiency')} value={`${(stats?.fuelEfficiency || 0).toFixed(0)}%`} sub={t('fuel.efficiencySub')} color="text-purple-400" />
      </div>

      {/* Deposit */}
      <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-8">
        <h3 className="text-xl font-bold mb-4">{t('fuel.deposit')}</h3>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <p className="text-gray-400 text-sm">{t('fuel.depositDesc')}</p>
            {addressInfo ? (
              <div className="bg-black/30 border border-white/10 rounded-lg p-4">
                <p className="text-xs text-gray-500 mb-2">{t('fuel.depositAddress')} ({addressInfo.network})</p>
                <p className="font-mono text-sm text-emerald-400 break-all">{addressInfo.address}</p>
                <button onClick={copyAddress} className="mt-3 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded text-sm transition-colors">
                  {copied ? t('fuel.copied') : t('fuel.copy')}
                </button>
              </div>
            ) : (
              <div className="bg-black/30 border border-amber-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <p className="text-xs text-amber-400 font-semibold">Public Preview</p>
                </div>
                <p className="text-gray-400 text-sm">{t('fuel.demoNotice')}</p>
              </div>
            )}
          </div>
          <div className="space-y-3">
            <p className="text-gray-400 text-sm font-medium">{t('fuel.yourDeposit')}</p>
            <div className="space-y-2 text-sm">
              {[
                { sats: 10_000, label: '10K sats' },
                { sats: 100_000, label: '100K sats' },
                { sats: 1_000_000, label: '1M sats' },
                { sats: 50_000_000, label: '0.5 BSV' },
                { sats: 100_000_000, label: '1 BSV' },
              ].map(({ sats, label }) => (
                <div key={sats} className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-gray-400">{label}</span>
                  <span className="text-emerald-400 font-bold">{formatNumber(Math.floor(sats * 0.96 / costPerTx))} TXs</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Donors */}
      <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold">{t('fuel.donorsTitle')}</h3>
          <span className="text-xs text-gray-500">
            {stats?.activeDonors || 0} {t('fuel.active')} / {stats?.totalDonors || 0} {t('fuel.total')}
          </span>
        </div>
        {donors.length > 0 ? (
          <div className="space-y-3">
            {donors.map((d) => {
              const pct = d.amountSats > 0 ? (d.satsSpent / d.amountSats) * 100 : 0;
              const name = d.alias || d.depositTxid.slice(0, 8) + '...' + d.depositTxid.slice(-4);
              return (
                <div key={d.depositTxid} className="flex items-center gap-4 py-2 border-b border-white/5 last:border-0">
                  <div className={`w-2 h-2 rounded-full ${d.status === 'active' ? 'bg-emerald-500' : 'bg-gray-500'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-mono truncate">{name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-400 text-sm font-bold">{formatNumber(d.txsGenerated)} TXs</p>
                    <p className="text-gray-500 text-xs">{d.co2Recorded.toFixed(1)} t CO2</p>
                  </div>
                  <div className="w-16">
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-600 text-center py-8">{t('fuel.beFirst')}</p>
        )}
      </div>

      {/* How it works */}
      <div className="text-center space-y-8">
        <h3 className="text-2xl font-bold">{t('fuel.howItWorks')}</h3>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { n: '1', title: t('fuel.step1'), desc: t('fuel.step1Desc') },
            { n: '2', title: t('fuel.step2'), desc: t('fuel.step2Desc') },
            { n: '3', title: t('fuel.step3'), desc: t('fuel.step3Desc') },
          ].map(({ n, title, desc }) => (
            <div key={n} className="space-y-3">
              <div className="text-4xl font-black text-emerald-500/20">{n}</div>
              <h4 className="font-bold text-white">{title}</h4>
              <p className="text-gray-500 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
