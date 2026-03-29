'use client';

import type { PublicStats } from '@/types/public-dashboard';
import { useI18n } from '../i18n/context';

interface MetricsGridProps {
  stats: PublicStats | null;
  loading: boolean;
}

function MetricCard({
  label,
  value,
  sub,
  accent = false,
  loading = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  loading?: boolean;
}) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">{label}</p>
      {loading ? (
        <div className="h-9 w-24 bg-white/10 rounded-lg animate-pulse" />
      ) : (
        <p className={`text-3xl font-black ${accent ? 'text-emerald-400' : 'text-white'}`}>
          {value}
        </p>
      )}
      {sub && <p className="text-xs text-gray-600 mt-1.5">{sub}</p>}
    </div>
  );
}

export default function MetricsGrid({ stats, loading }: MetricsGridProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label={t('metrics.certificates')}
          value={stats?.totalCertificates != null ? `${stats.totalCertificates}+` : '—'}
          sub={t('metrics.certificatesSub')}
          accent
          loading={loading}
        />
        <MetricCard
          label={t('metrics.batches')}
          value={stats?.totalBatches != null ? stats.totalBatches.toLocaleString() : '—'}
          sub={t('metrics.batchesSub')}
          loading={loading}
        />
        <MetricCard
          label={t('metrics.blockHeight')}
          value={stats?.blockHeight ? stats.blockHeight.toLocaleString() : '—'}
          sub={t('metrics.blockHeightSub')}
          loading={loading}
        />
        <MetricCard
          label={t('metrics.feeRate')}
          value={stats?.feeRate ?? '0.5 sat/byte'}
          sub={t('metrics.feeRateSub')}
        />
      </div>

      {stats?.oracleStatus === 'online' && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-600 mb-1">{t('metrics.totalReadings')}</p>
            <p className="text-sm font-semibold text-gray-300">
              {stats.totalReadings != null ? stats.totalReadings.toLocaleString() : '—'}
            </p>
          </div>
          <div className="bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-600 mb-1">{t('metrics.throughput')}</p>
            <p className="text-sm font-semibold text-gray-300">
              {stats.throughputDisplay ?? '—'}
            </p>
          </div>
          <div className="bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-600 mb-1">{t('metrics.lastUpdate')}</p>
            <p className="text-sm font-semibold text-gray-300">
              {stats.lastPublicUpdate
                ? new Date(stats.lastPublicUpdate).toLocaleTimeString()
                : '—'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
