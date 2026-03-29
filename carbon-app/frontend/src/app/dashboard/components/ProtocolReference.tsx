'use client';

import { useI18n } from '../i18n/context';

export default function ProtocolReference() {
  const { lang, t } = useI18n();

  const PROTOCOL_TABLE = [
    { label: lang === 'es' ? 'Red' : 'Network', value: 'Bitcoin SV Mainnet' },
    { label: 'MAP App Tag', value: 'app=carbonchain' },
    { label: lang === 'es' ? 'Tamaño TX (individual)' : 'TX size (single)', value: '~195 bytes' },
    { label: lang === 'es' ? 'Tamaño TX (batch)' : 'TX size (batch header)', value: '91 bytes binary' },
    { label: lang === 'es' ? 'Tasa de comisión' : 'Fee rate', value: '0.5 sat/byte (ARC)' },
    { label: lang === 'es' ? 'Motor de batch' : 'Batch engine', value: 'Zig SHA-256 (38ns/op)' },
    { label: lang === 'es' ? 'Firma' : 'Signing', value: 'ECDSA secp256k1' },
    { label: lang === 'es' ? 'Emisor' : 'Broadcaster', value: 'ARC' },
  ];

  const steps = [
    { step: '01', icon: '📡', title: t('protocol.step1Title'), desc: t('protocol.step1Desc') },
    { step: '02', icon: '⛓', title: t('protocol.step2Title'), desc: t('protocol.step2Desc') },
    { step: '03', icon: '🔍', title: t('protocol.step3Title'), desc: t('protocol.step3Desc') },
  ];

  return (
    <section className="relative border-t border-white/5">
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'url(/images/protocol-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.15 }} />
      <div className="relative max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <p className="text-xs text-emerald-400 font-semibold tracking-widest uppercase mb-3">
            {t('protocol.sectionTitle')}
          </p>
          <h2 className="text-3xl font-black">{t('protocol.title')}</h2>
          <p className="text-gray-400 mt-3 max-w-xl mx-auto text-sm leading-relaxed">
            {t('protocol.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {steps.map((item) => (
            <div key={item.step} className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{item.icon}</span>
                <span className="text-4xl font-black text-emerald-500/10">{item.step}</span>
              </div>
              <h3 className="text-base font-bold mb-2">{item.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-gray-900/60 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {t('protocol.refTitle')}
            </h3>
            <span className="text-xs text-gray-700">{t('protocol.refStatic')}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-5 gap-x-6">
            {PROTOCOL_TABLE.map((item) => (
              <div key={item.label}>
                <p className="text-xs text-gray-600 mb-1">{item.label}</p>
                <p className="font-mono text-sm text-gray-300">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
