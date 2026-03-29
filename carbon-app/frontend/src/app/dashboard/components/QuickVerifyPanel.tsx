'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { verifyTxOnWoC } from '@/lib/woc';
import type { PublicVerifyResult } from '@/types/public-dashboard';
import { useI18n } from '../i18n/context';

const TXID_REGEX = /^[0-9a-fA-F]{64}$/;
type VerifyState = 'idle' | 'loading' | 'found' | 'notfound' | 'invalid';

export default function QuickVerifyPanel() {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [state, setState] = useState<VerifyState>('idle');
  const [result, setResult] = useState<PublicVerifyResult | null>(null);
  const [errMsg, setErrMsg] = useState('');

  const handleVerify = useCallback(async () => {
    const txid = input.trim();
    if (!TXID_REGEX.test(txid)) {
      setErrMsg(t('verify.invalid'));
      setState('invalid');
      return;
    }
    setState('loading');
    setResult(null);
    setErrMsg('');
    const found = await verifyTxOnWoC(txid);
    if (!found) { setState('notfound'); return; }
    setResult(found);
    setState('found');
  }, [input, t]);

  function formatTime(ms: number | null): string {
    if (!ms) return '—';
    return new Date(ms).toLocaleString();
  }

  return (
    <div className="relative bg-gray-900/60 border border-white/10 rounded-2xl p-8 overflow-hidden">
      <div className="absolute right-0 top-0 w-48 h-48 pointer-events-none opacity-10 hidden md:block" style={{ backgroundImage: 'url(/images/verify-fingerprint.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
      <div className="relative mb-6">
        <h2 className="text-lg font-bold text-white">{t('verify.title')}</h2>
        <p className="text-sm text-gray-400 mt-1">{t('verify.subtitle')}</p>
      </div>

      <div className="flex gap-3 max-w-2xl">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
          placeholder={t('verify.placeholder')}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 font-mono text-sm text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
          spellCheck={false}
          autoComplete="off"
        />
        <button
          onClick={handleVerify}
          disabled={state === 'loading' || input.trim().length === 0}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
        >
          {state === 'loading' ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {t('verify.querying')}
            </span>
          ) : (
            t('verify.button')
          )}
        </button>
      </div>

      {state === 'found' && result && (
        <div className="mt-6 bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5 flex items-start gap-4">
            <span
              className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                result.carbonchainMarkerDetected
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {result.carbonchainMarkerDetected ? '✓' : '?'}
            </span>
            <div>
              <p className={`text-sm font-semibold ${result.carbonchainMarkerDetected ? 'text-emerald-400' : 'text-amber-400'}`}>
                {result.carbonchainMarkerDetected ? t('verify.markerFound') : t('verify.markerNotFound')}
              </p>
              <p className="text-xs text-gray-500 font-mono mt-0.5 break-all">{result.txid}</p>
            </div>
          </div>

          <div className="px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm border-b border-white/5">
            <div>
              <p className="text-xs text-gray-600 mb-1">{t('verify.block')}</p>
              <p className="text-white font-mono">
                {result.blockHeight != null ? result.blockHeight.toLocaleString() : t('verify.mempool')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">{t('verify.confirmations')}</p>
              <p className="text-white">{result.confirmations.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">{t('verify.txSize')}</p>
              <p className="text-white">{result.txSizeBytes} bytes</p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">{t('verify.timestamp')}</p>
              <p className="text-white text-xs">{formatTime(result.timestampMs)}</p>
            </div>
          </div>

          <div className="px-5 py-4 bg-white/[0.02]">
            <p className="text-xs text-gray-600 leading-relaxed">
              <span className="text-gray-500 font-semibold">{t('verify.whatProves')}</span>
              {result.disclaimer}
            </p>
          </div>

          <div className="px-5 py-3 border-t border-white/5 flex items-center justify-between">
            <p className="text-xs text-gray-700">{t('verify.source')}</p>
            <div className="flex items-center gap-4">
              <Link href={`/verify?txid=${result.txid}`} className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
                {t('verify.fullProtocol')}
              </Link>
              <a href={`https://whatsonchain.com/tx/${result.txid}`} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors">
                {t('verify.openWoc')}
              </a>
            </div>
          </div>
        </div>
      )}

      {state === 'notfound' && (
        <div className="mt-4 bg-red-500/5 border border-red-500/20 rounded-xl px-5 py-4">
          <p className="text-sm text-red-400">{t('verify.notFound')}</p>
          <p className="text-xs text-gray-600 mt-1">{t('verify.notFoundHint')}</p>
        </div>
      )}

      {state === 'invalid' && <p className="mt-3 text-sm text-red-400">{errMsg}</p>}

      <p className="mt-5 text-xs text-gray-700 leading-relaxed">
        {t('verify.footerNote')}{' '}
        {t('verify.forComplete')}{' '}
        <Link href="/verify" className="text-emerald-600 hover:text-emerald-500 transition-colors">
          {t('verify.verifyPage')}
        </Link>
        .
      </p>
    </div>
  );
}
