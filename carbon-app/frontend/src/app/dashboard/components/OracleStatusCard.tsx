'use client';

import type { PublicNetworkStatus, OraclePublicStatus } from '@/types/public-dashboard';
import { useI18n } from '../i18n/context';

interface OracleStatusCardProps {
  network: PublicNetworkStatus;
  oracleStatus: OraclePublicStatus;
}

export default function OracleStatusCard({ network, oracleStatus }: OracleStatusCardProps) {
  const { t } = useI18n();

  const networkColor = network.online ? 'text-emerald-400' : 'text-gray-500';
  const networkDot = network.online ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600';

  const oracleColor =
    oracleStatus === 'online'
      ? 'text-blue-400'
      : oracleStatus === 'unconfigured'
        ? 'text-gray-600'
        : 'text-amber-500';
  const oracleDot =
    oracleStatus === 'online'
      ? 'bg-blue-400 animate-pulse'
      : oracleStatus === 'unconfigured'
        ? 'bg-gray-700'
        : 'bg-amber-500';
  const oracleLabel =
    oracleStatus === 'online'
      ? t('oracle.online')
      : oracleStatus === 'unconfigured'
        ? t('oracle.notConfigured')
        : t('oracle.offline');

  return (
    <div className="flex flex-col gap-3">
      <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${networkDot}`} />
        <span className={`text-sm font-semibold ${networkColor}`}>
          {network.online
            ? `${t('oracle.mainnet')} · ${t('oracle.block')} ${network.blockHeight.toLocaleString()}`
            : `${t('oracle.mainnet')} · ${t('oracle.connecting')}`}
        </span>
        <span className="text-xs text-gray-700 ml-1">{t('oracle.viaWoc')}</span>
      </div>

      <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${oracleDot}`} />
        <span className={`text-sm font-semibold ${oracleColor}`}>{oracleLabel}</span>
        <span className="text-xs text-gray-700 ml-1">{t('oracle.readOnly')}</span>
      </div>
    </div>
  );
}
