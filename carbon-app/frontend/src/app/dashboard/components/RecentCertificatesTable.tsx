'use client';

import type { PublicCertificate } from '@/types/public-dashboard';
import { isOracleConfigured } from '@/lib/public-api';
import { useI18n } from '../i18n/context';

interface RecentCertificatesTableProps {
  certificates: PublicCertificate[];
  loading: boolean;
  isDemo?: boolean;
}

function shortTxid(txid: string): string {
  return `${txid.slice(0, 8)}…${txid.slice(-6)}`;
}

function CertRow({ cert }: { cert: PublicCertificate }) {
  const { t } = useI18n();
  const isBatch = cert.certificateType === 'batch_data';

  function timeAgo(ts: number): string {
    if (!ts) return '—';
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t('certs.justNow');
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  }

  return (
    <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
      <td className="py-3 px-6">
        <span className="font-mono text-xs text-emerald-400">
          {shortTxid(cert.txid)}
        </span>
      </td>
      <td className="py-3 px-3">
        <span
          className={`text-xs px-2 py-0.5 rounded-full border ${
            isBatch
              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
              : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
          }`}
        >
          {isBatch ? t('certs.batch') : t('certs.single')}
        </span>
      </td>
      <td className="py-3 px-3 text-sm text-gray-300 hidden sm:table-cell max-w-[140px] truncate">
        {cert.sensorLabel}
      </td>
      <td className="py-3 px-3 text-sm text-gray-400 hidden md:table-cell max-w-[160px] truncate">
        {cert.location}
      </td>
      <td className="py-3 px-3 text-sm text-emerald-400 font-semibold text-right tabular-nums">
        {cert.co2Ppm} ppm
      </td>
      <td className="py-3 px-3 text-sm text-gray-500 text-right tabular-nums hidden lg:table-cell">
        {cert.tonnage.toFixed(3)} t
      </td>
      <td className="py-3 px-6 text-xs text-gray-600 text-right whitespace-nowrap">
        {timeAgo(cert.timestamp)}
      </td>
    </tr>
  );
}

export default function RecentCertificatesTable({
  certificates,
  loading,
  isDemo = false,
}: RecentCertificatesTableProps) {
  const { t } = useI18n();
  const configured = isOracleConfigured();

  return (
    <div className="bg-gray-900/60 border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-base font-bold">{t('certs.title')}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{t('certs.subtitle')}</p>
          </div>
          {isDemo && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 font-medium">
              {t('certs.demoLabel')}
            </span>
          )}
        </div>
        {loading && configured && (
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {t('certs.loading')}
          </div>
        )}
      </div>

      {!loading && certificates.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-gray-500 text-sm">
            {t('certs.empty')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-gray-600 border-b border-white/5">
                <th className="text-left px-6 py-3 font-medium">{t('certs.colTxid')}</th>
                <th className="text-left px-3 py-3 font-medium">{t('certs.colType')}</th>
                <th className="text-left px-3 py-3 font-medium hidden sm:table-cell">{t('certs.colSensor')}</th>
                <th className="text-left px-3 py-3 font-medium hidden md:table-cell">{t('certs.colLocation')}</th>
                <th className="text-right px-3 py-3 font-medium">{t('certs.colCo2')}</th>
                <th className="text-right px-3 py-3 font-medium hidden lg:table-cell">{t('certs.colTonnage')}</th>
                <th className="text-right px-6 py-3 font-medium">{t('certs.colAge')}</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-white/5">
                      {Array.from({ length: 7 }).map((__, j) => (
                        <td key={j} className="py-3 px-3">
                          <div className="h-4 bg-white/5 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                : certificates.map((cert) => <CertRow key={cert.txid} cert={cert} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
