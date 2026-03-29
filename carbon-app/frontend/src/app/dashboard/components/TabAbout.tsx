'use client';

import { useI18n } from '../i18n/context';

function ProblemCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
      <h3 className="text-lg font-bold text-red-400 mb-2">{title}</h3>
      <p className="text-sm text-gray-400">{desc}</p>
    </div>
  );
}

function SolutionCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-6">
      <h3 className="text-lg font-bold text-emerald-400 mb-2">{title}</h3>
      <p className="text-sm text-gray-400">{desc}</p>
    </div>
  );
}

export default function TabAbout() {
  const { lang, t } = useI18n();

  return (
    <div className="space-y-16">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {t('about.badge')}
        </div>
        <h2 className="text-4xl md:text-5xl font-black mb-4">
          <span className="text-emerald-400">Carbon</span>
          <span className="text-white">Chain</span>
        </h2>
        <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-3">
          {t('about.tagline')}
        </p>
        <p className="text-gray-500">
          {t('about.subtitle')}
        </p>
      </div>

      {/* Problem */}
      <div>
        <h3 className="text-2xl font-bold text-center mb-8">{t('about.problemTitle')}</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <ProblemCard title={t('about.doubleCounting')} desc={t('about.doubleCountingDesc')} />
          <ProblemCard title={t('about.slowVerification')} desc={t('about.slowVerificationDesc')} />
          <ProblemCard title={t('about.highCosts')} desc={t('about.highCostsDesc')} />
        </div>
      </div>

      {/* Solution */}
      <div>
        <h3 className="text-2xl font-bold text-center mb-8">{t('about.solutionTitle')}</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <SolutionCard title={t('about.immutableRecords')} desc={t('about.immutableRecordsDesc')} />
          <SolutionCard title={t('about.realTimeVerification')} desc={t('about.realTimeVerificationDesc')} />
          <SolutionCard title={t('about.directMarket')} desc={t('about.directMarketDesc')} />
        </div>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center py-10 border-y border-white/5">
        {[
          { value: '856', label: lang === 'es' ? 'Sensores conectados' : 'Connected Sensors' },
          { value: '13M+', label: lang === 'es' ? 'TXs en 24h (stress test)' : 'TXs in 24h (stress test)' },
          { value: '<$0.001', label: lang === 'es' ? 'Por registro verificable' : 'Per verifiable record' },
          { value: '60+ TPS', label: lang === 'es' ? 'Rendimiento validado' : 'Validated throughput' },
        ].map(({ value, label }) => (
          <div key={label}>
            <div className="text-3xl font-black text-emerald-400">{value}</div>
            <div className="text-sm text-gray-500 mt-1">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
