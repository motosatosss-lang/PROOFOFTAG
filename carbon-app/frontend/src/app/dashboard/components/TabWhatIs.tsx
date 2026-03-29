'use client';

import { useState } from 'react';
import { useI18n } from '../i18n/context';
import type { TranslationKey } from '../i18n/translations';

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-white/10 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-white/[0.03] transition-all focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
      >
        <span className="text-sm font-semibold text-white pr-4">{q}</span>
        <span className={`text-emerald-400 text-lg flex-shrink-0 transition-transform ${open ? 'rotate-45' : ''}`}>+</span>
      </button>
      {open && (
        <div className="px-6 pb-5">
          <p className="text-sm text-gray-400 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function TabWhatIs() {
  const { t } = useI18n();

  const faqs: { q: TranslationKey; a: TranslationKey }[] = [
    { q: 'whatIs.q1', a: 'whatIs.a1' },
    { q: 'whatIs.q2', a: 'whatIs.a2' },
    { q: 'whatIs.q3', a: 'whatIs.a3' },
    { q: 'whatIs.q4', a: 'whatIs.a4' },
    { q: 'whatIs.q5', a: 'whatIs.a5' },
    { q: 'whatIs.q6', a: 'whatIs.a6' },
    { q: 'whatIs.q7', a: 'whatIs.a7' },
    { q: 'whatIs.q8', a: 'whatIs.a8' },
    { q: 'whatIs.q9', a: 'whatIs.a9' },
    { q: 'whatIs.q10', a: 'whatIs.a10' },
  ];

  return (
    <div className="space-y-16">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Verifiable Evidence Protocol
        </div>
        <h2 className="font-heading text-3xl md:text-5xl font-black mb-6">{t('whatIs.title')}</h2>
        <p className="text-lg text-gray-300 max-w-2xl mx-auto mb-4">{t('whatIs.subtitle')}</p>
        <p className="text-sm text-gray-500 max-w-3xl mx-auto leading-relaxed">{t('whatIs.intro')}</p>
      </div>

      {/* How it works */}
      <div>
        <h3 className="font-heading text-2xl font-bold text-center mb-10">{t('whatIs.howTitle')}</h3>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { n: '01', icon: '📡', title: t('whatIs.step1'), desc: t('whatIs.step1Desc') },
            { n: '02', icon: '⛓', title: t('whatIs.step2'), desc: t('whatIs.step2Desc') },
            { n: '03', icon: '🔍', title: t('whatIs.step3'), desc: t('whatIs.step3Desc') },
          ].map(({ n, icon, title, desc }) => (
            <div key={n} className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{icon}</span>
                <span className="text-4xl font-black text-emerald-500/10">{n}</span>
              </div>
              <h4 className="text-base font-bold mb-2">{title}</h4>
              <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ProofTag section */}
      <div className="relative bg-gray-900/60 border border-white/10 rounded-2xl p-8 overflow-hidden">
        <div className="absolute right-0 top-0 w-full h-full pointer-events-none opacity-5" style={{ backgroundImage: 'url(/images/prooftag-bg.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="relative">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 font-bold text-sm">PT</span>
            </div>
            <h3 className="font-heading text-xl font-bold">{t('whatIs.prooftagTitle')}</h3>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">{t('whatIs.prooftagDesc')}</p>
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { value: '< 2s', label: 'Verification' },
              { value: '~$0.0003', label: 'Per product' },
              { value: '33 bytes', label: 'Per checkpoint' },
              { value: '99.2%', label: 'Success rate' },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-xl font-black text-emerald-400">{value}</div>
                <div className="text-xs text-gray-500 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Numbers bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center py-8 border-y border-white/5">
        {[
          { value: '856', label: 'Sensors' },
          { value: '60+ TPS', label: 'Throughput' },
          { value: '13M+', label: 'Stress test TXs' },
          { value: '<$0.001', label: 'Per record' },
        ].map(({ value, label }) => (
          <div key={label}>
            <div className="text-3xl font-black text-emerald-400">{value}</div>
            <div className="text-sm text-gray-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* FAQ */}
      <div>
        <h3 className="font-heading text-2xl font-bold text-center mb-10">{t('whatIs.faqTitle')}</h3>
        <div className="max-w-3xl mx-auto space-y-3">
          {faqs.map(({ q, a }) => (
            <FaqItem key={q} q={t(q)} a={t(a)} />
          ))}
        </div>
      </div>
    </div>
  );
}
