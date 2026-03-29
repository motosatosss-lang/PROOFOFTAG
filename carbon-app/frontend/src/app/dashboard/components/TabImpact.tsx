'use client';

import { useI18n } from '../i18n/context';

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">{label}</p>
      <p className={`text-3xl font-black ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-600 mt-1.5">{sub}</p>}
    </div>
  );
}

export default function TabImpact() {
  const { lang, t } = useI18n();

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-black">{t('impact.heroTitle')}</h2>
        <p className="text-gray-400 mt-3 max-w-lg mx-auto text-sm leading-relaxed">
          {t('impact.heroSubtitle')}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t('impact.co2Label')} value="142.7" sub="tons" color="text-emerald-400" />
        <StatCard label={t('impact.txLabel')} value="48,291" color="text-blue-400" />
        <StatCard label={t('impact.sensorsLabel')} value="856" color="text-purple-400" />
        <StatCard label={t('impact.tpsLabel')} value="12.4" sub="batch/s" color="text-yellow-400" />
      </div>

      {/* Network Health */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-6">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            {lang === 'es' ? 'Rendimiento' : 'Performance'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'TPS actual' : 'Current TPS'}</span><span className="text-white font-semibold">12.4</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'TPS medio' : 'Avg TPS'}</span><span className="text-white font-semibold">8.7</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'TPS pico' : 'Peak TPS'}</span><span className="text-white font-semibold">63.6</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'Objetivo' : 'Target'}</span><span className="text-emerald-400 font-semibold">60+</span></div>
          </div>
        </div>

        <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-6">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            {lang === 'es' ? 'Economia' : 'Economy'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'Comisiones totales' : 'Total fees'}</span><span className="text-white font-semibold">4,731 sats</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">Fee rate</span><span className="text-white font-semibold">0.5 sat/byte</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'Coste/TX' : 'Cost/TX'}</span><span className="text-white font-semibold">~98 sats</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">TXs/BSV</span><span className="text-emerald-400 font-semibold">~1,075,268</span></div>
          </div>
        </div>

        <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-6">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            {lang === 'es' ? 'Impacto Global' : 'Global Impact'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between"><span className="text-gray-400 text-sm">CO2 total</span><span className="text-white font-semibold">142.7 t</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">TXs</span><span className="text-white font-semibold">48,291</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'Tasa de exito' : 'Success rate'}</span><span className="text-white font-semibold">99.2%</span></div>
            <div className="flex justify-between"><span className="text-gray-400 text-sm">{lang === 'es' ? 'Red' : 'Network'}</span><span className="text-emerald-400 font-semibold">BSV Mainnet</span></div>
          </div>
        </div>
      </div>

      {/* Sensor locations */}
      <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-6">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
          {lang === 'es' ? 'Estaciones de Sensores' : 'Sensor Stations'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {[
            { city: 'Madrid', co2: '412 ppm' },
            { city: 'Amazonia', co2: '389 ppm' },
            { city: 'Singapore', co2: '405 ppm' },
            { city: 'London', co2: '418 ppm' },
            { city: 'Sydney', co2: '395 ppm' },
            { city: 'New York', co2: '421 ppm' },
            { city: 'Tokyo', co2: '408 ppm' },
            { city: 'Berlin', co2: '399 ppm' },
            { city: 'Nairobi', co2: '387 ppm' },
            { city: lang === 'es' ? '+846 mas' : '+846 more', co2: '—' },
          ].map((s) => (
            <div key={s.city} className="bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 flex items-center gap-3">
              <img src="/images/sensor-icon.png" alt="" className="w-8 h-8 opacity-60 flex-shrink-0" />
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-sm font-semibold text-white">{s.city}</span>
                </div>
                <p className="text-xs text-emerald-400 font-mono">{s.co2}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
