'use client';

/**
 * /dashboard — CarbonChain Public Read-Only Dashboard (Tabbed + Bilingual)
 *
 * ─── SECURITY BOUNDARY ────────────────────────────────────────────────────────
 * This page is intentionally read-only.
 * - No wallet access, no signing, no fund movement
 * - All oracle data passes through typed DTO mappers (lib/public-api.ts)
 * - Language toggle (EN/ES) via flag buttons — no server dependency
 * - Tabs embed all demo content without leaving the dashboard shell
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useCallback } from 'react';

import { getNetworkStatus } from '@/lib/woc';
import {
  fetchPublicCertificates,
  fetchPublicStats,
  isOracleConfigured,
} from '@/lib/public-api';

import type {
  PublicCertificate,
  PublicStats,
  PublicNetworkStatus,
  DashboardLoadState,
} from '@/types/public-dashboard';

import { I18nProvider, useI18n } from './i18n/context';
import DashboardNav, { type TabId } from './components/DashboardNav';
import ReadOnlyBanner from './components/ReadOnlyBanner';
import OracleStatusCard from './components/OracleStatusCard';
import MetricsGrid from './components/MetricsGrid';
import RecentCertificatesTable from './components/RecentCertificatesTable';
import QuickVerifyPanel from './components/QuickVerifyPanel';
import ProtocolReference from './components/ProtocolReference';
import PublicFooter from './components/PublicFooter';
import TabWhatIs from './components/TabWhatIs';
import TabImpact from './components/TabImpact';
import TabFuel from './components/TabFuel';
import TabProofTag from './components/TabProofTag';
import TabAbout from './components/TabAbout';

const REFRESH_INTERVAL_MS = 30_000;

function DashboardContent() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [certificates, setCertificates] = useState<PublicCertificate[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [network, setNetwork] = useState<PublicNetworkStatus>({
    blockHeight: 0,
    online: false,
    source: 'whatsonchain',
  });
  const [loadState, setLoadState] = useState<DashboardLoadState>('loading');
  const [lastRefreshed, setLastRefreshed] = useState<number>(0);
  const [usingDemoCerts, setUsingDemoCerts] = useState(false);

  const DEMO_STATS: PublicStats = {
    totalCertificates: 48,
    totalBatches: 12_847,
    totalReadings: 48_291,
    blockHeight: 0,
    feeRate: '0.5 sat/byte',
    oracleStatus: 'online',
    lastPublicUpdate: Date.now(),
    throughputDisplay: '12.4 batch/s',
  };

  const DEMO_CERTS: PublicCertificate[] = [
    { txid: 'a3f8c2b1e9d04a6f7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0', timestamp: Date.now() - 120_000, certificateType: 'batch_data', sensorLabel: 'Madrid Central', location: 'Madrid, Spain', co2Ppm: 412, tonnage: 0.847, status: 'verified' },
    { txid: 'b7e4d1c8f5a2039b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9', timestamp: Date.now() - 240_000, certificateType: 'sensor_data', sensorLabel: 'Amazonia Norte', location: 'Manaus, Brazil', co2Ppm: 389, tonnage: 1.203, status: 'verified' },
    { txid: 'c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0', timestamp: Date.now() - 480_000, certificateType: 'batch_data', sensorLabel: 'Singapore Hub', location: 'Singapore', co2Ppm: 405, tonnage: 0.592, status: 'verified' },
    { txid: 'd1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2', timestamp: Date.now() - 900_000, certificateType: 'sensor_data', sensorLabel: 'London South', location: 'London, UK', co2Ppm: 418, tonnage: 0.714, status: 'verified' },
    { txid: 'e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6', timestamp: Date.now() - 1_500_000, certificateType: 'batch_data', sensorLabel: 'Sydney East', location: 'Sydney, Australia', co2Ppm: 395, tonnage: 0.931, status: 'verified' },
    { txid: 'f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1', timestamp: Date.now() - 2_100_000, certificateType: 'sensor_data', sensorLabel: 'Tokyo Shibuya', location: 'Tokyo, Japan', co2Ppm: 408, tonnage: 0.663, status: 'verified' },
    { txid: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b', timestamp: Date.now() - 3_000_000, certificateType: 'batch_data', sensorLabel: 'Berlin Mitte', location: 'Berlin, Germany', co2Ppm: 399, tonnage: 1.105, status: 'verified' },
    { txid: '2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c', timestamp: Date.now() - 4_200_000, certificateType: 'sensor_data', sensorLabel: 'Nairobi West', location: 'Nairobi, Kenya', co2Ppm: 387, tonnage: 0.478, status: 'verified' },
  ];

  const refresh = useCallback(async () => {
    const [certs, networkStatus] = await Promise.all([
      fetchPublicCertificates(),
      getNetworkStatus(),
    ]);
    const publicStats = await fetchPublicStats(certs.length, networkStatus.blockHeight);

    // Use real certs if oracle responds, otherwise show demo data
    const isDemo = certs.length === 0;
    setCertificates(isDemo ? DEMO_CERTS : certs);
    setUsingDemoCerts(isDemo);
    setNetwork(networkStatus);

    const finalStats = publicStats ?? {
      ...DEMO_STATS,
      blockHeight: networkStatus.blockHeight || 890_124,
    };
    setStats(finalStats);
    setLastRefreshed(Date.now());
    const oracleOk = finalStats.oracleStatus === 'online';
    const wocOk = networkStatus.online;
    setLoadState(oracleOk || wocOk ? 'ready' : 'degraded');
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const isLoading = loadState === 'loading';
  const oracleStatus = stats?.oracleStatus ?? (isOracleConfigured() ? 'offline' : 'unconfigured');

  return (
    <div className="font-body min-h-screen bg-gray-950 text-white">
      <DashboardNav
        lastRefreshed={lastRefreshed}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Banner below nav */}
      <div className="fixed top-14 md:top-14 left-0 right-0 z-40">
        <ReadOnlyBanner position="top" />
      </div>

      {/* Content area — offset for fixed nav + banner + mobile tabs */}
      <div className="pt-[100px] md:pt-[88px]">
        {/* ── Tab: Dashboard ─────────────────────────────────── */}
        {activeTab === 'dashboard' && (
          <>
            <section className="relative">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage: 'url(/images/hero-bg.jpg)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center top',
                  opacity: 0.3,
                }}
              />
              <div className="relative max-w-6xl mx-auto px-6 pt-12 pb-10">
                <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-8 mb-10">
                  <div>
                    <OracleStatusCard network={network} oracleStatus={oracleStatus} />
                    <h1 className="font-heading text-4xl md:text-5xl font-black tracking-tight leading-tight mt-6">
                      {t('hero.title')}
                    </h1>
                    <p className="text-gray-300 mt-3 text-base max-w-lg leading-relaxed">
                      {t('hero.subtitle')}
                    </p>
                    <p className="text-gray-600 mt-2 text-xs font-mono tracking-wide">
                      {t('hero.stats')}
                    </p>
                  </div>
                  <div className="flex-shrink-0 bg-white/5 border border-white/10 rounded-xl px-5 py-4 font-mono text-sm">
                    <p className="text-xs text-gray-600 mb-1">{t('hero.protocolTag')}</p>
                    <p className="text-emerald-400">MAP app=carbonchain</p>
                    <p className="text-xs text-gray-600 mt-2 mb-1">{t('hero.network')}</p>
                    <p className="text-white">BSV Mainnet</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs text-emerald-400">Running</span>
                    </div>
                  </div>
                </div>
                <MetricsGrid stats={stats} loading={isLoading} />
              </div>
            </section>

            <section className="max-w-6xl mx-auto px-6 pb-10">
              <RecentCertificatesTable certificates={certificates} loading={isLoading} isDemo={usingDemoCerts} />
            </section>

            <section className="max-w-6xl mx-auto px-6 pb-16">
              <QuickVerifyPanel />
            </section>

            <ProtocolReference />
          </>
        )}

        {/* ── Tab: What is CarbonChain ────────────────────────── */}
        {activeTab === 'whatIs' && (
          <section className="relative">
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/verify-fingerprint.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.06 }} />
            <div className="relative max-w-6xl mx-auto px-6 py-12">
              <TabWhatIs />
            </div>
          </section>
        )}

        {/* ── Tab: Impact ────────────────────────────────────── */}
        {activeTab === 'impact' && (
          <section className="relative">
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/impact-map.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.15 }} />
            <div className="relative max-w-6xl mx-auto px-6 py-12">
              <TabImpact />
            </div>
          </section>
        )}

        {/* ── Tab: Fuel ──────────────────────────────────────── */}
        {activeTab === 'fuel' && (
          <section className="relative">
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/fuel-flow.jpg)', backgroundSize: 'cover', backgroundPosition: 'center bottom', opacity: 0.12 }} />
            <div className="relative max-w-6xl mx-auto px-6 py-12">
              <TabFuel />
            </div>
          </section>
        )}

        {/* ── Tab: ProofTag ──────────────────────────────────── */}
        {activeTab === 'prooftag' && (
          <section className="relative">
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/prooftag-bg.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.1 }} />
            <div className="relative max-w-6xl mx-auto px-6 py-12">
              <TabProofTag />
            </div>
          </section>
        )}

        {/* ── Tab: About ─────────────────────────────────────── */}
        {activeTab === 'about' && (
          <section className="relative">
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/earth-network.png)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.15 }} />
            <div className="relative max-w-6xl mx-auto px-6 py-12">
              <TabAbout />
            </div>
          </section>
        )}
      </div>

      <PublicFooter />
    </div>
  );
}

export default function PublicDashboard() {
  return (
    <I18nProvider>
      <DashboardContent />
    </I18nProvider>
  );
}
