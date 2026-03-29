'use client';

import { useState, useCallback } from 'react';
import { useI18n } from '../i18n/context';
const PROOFTAG_API_URL = process.env.NEXT_PUBLIC_PROOFTAG_API_URL || '';

const DEMO_PRODUCTS = [
  {
    id: 'VAX-2026-CLEAN',
    labelKey: 'Vacuna OK' as const,
    descEn: '8 checkpoints, perfect cold chain',
    descEs: '8 checkpoints, cadena de frio perfecta',
    verdict: 'VERIFIED' as const,
    temp: '4.2°C avg',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'emerald',
    icon: '\u2713',
  },
  {
    id: 'VAX-2026-WARN',
    labelKey: 'Vacuna Warning' as const,
    descEn: 'Temperature near limit at customs',
    descEs: 'Temperatura cercana al limite en aduanas',
    verdict: 'PARTIAL' as const,
    temp: '7.8°C peak',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'yellow',
    icon: '\u26A0',
  },
  {
    id: 'VAX-2026-BREACH',
    labelKey: 'Vacuna Compromised' as const,
    descEn: 'Cold chain broken — 2 breaches detected',
    descEs: 'Cadena de frio rota — 2 brechas detectadas',
    verdict: 'FAILED' as const,
    temp: '12.3°C peak',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'red',
    icon: '\u2717',
  },
];

type DemoVerdict = 'VERIFIED' | 'PARTIAL' | 'FAILED';

export default function TabProofTag() {
  const { lang, t } = useI18n();
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    verdict: DemoVerdict;
    checkpoints: number;
    breaches: number;
    duration: string;
    merkleRoot: string;
  } | null>(null);

  const verdictLabel = (v: DemoVerdict) =>
    v === 'VERIFIED' ? t('prooftag.verified')
    : v === 'PARTIAL' ? t('prooftag.partial')
    : t('prooftag.failed');

  const verdictStyle = (v: DemoVerdict) =>
    v === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
    : v === 'PARTIAL' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40'
    : 'bg-red-500/20 text-red-400 border-red-500/40';

  const handleDemo = useCallback(async (idx: number) => {
    setSelected(idx);
    setLoading(true);
    setResult(null);
    const product = DEMO_PRODUCTS[idx];
    try {
      const res = await fetch(`${PROOFTAG_API_URL}/api/v1/prooftag/verify/${product.id}`);
      if (res.ok) {
        const data = await res.json();
        setResult({
          verdict: data.verdict,
          checkpoints: data.chain.totalCheckpoints,
          breaches: data.chain.breachCount,
          duration: `${data.chain.durationHours}h`,
          merkleRoot: data.proof.merkleRoot,
        });
      } else {
        throw new Error('fallback');
      }
    } catch {
      setResult({
        verdict: product.verdict,
        checkpoints: 8,
        breaches: product.verdict === 'FAILED' ? 2 : 0,
        duration: product.duration,
        merkleRoot: 'a1b2c3d4e5f6...demo',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const sectors = [
    { label: lang === 'es' ? 'Farmaceutico' : 'Pharmaceutical', range: '2-8°C', desc: lang === 'es' ? 'Vacunas, insulina, biologicos' : 'Vaccines, insulin, biologics', dot: 'bg-emerald-500' },
    { label: lang === 'es' ? 'Alimentario' : 'Food', range: '-2 a 5°C', desc: lang === 'es' ? 'Carne, lacteos, mariscos' : 'Meat, dairy, seafood', dot: 'bg-blue-500' },
    { label: lang === 'es' ? 'Quimico' : 'Chemical', range: '-20 a 40°C', desc: lang === 'es' ? 'Reactivos, materiales peligrosos' : 'Reagents, hazardous materials', dot: 'bg-orange-500' },
    { label: lang === 'es' ? 'Lujo' : 'Luxury', range: lang === 'es' ? 'Autenticidad' : 'Authenticity', desc: lang === 'es' ? 'Relojes, bolsos, vinos' : 'Watches, bags, wines', dot: 'bg-purple-500' },
    { label: lang === 'es' ? 'Agricultura' : 'Agriculture', range: '0-35°C', desc: lang === 'es' ? 'Semillas, fertilizantes' : 'Seeds, fertilizers', dot: 'bg-yellow-500' },
    { label: lang === 'es' ? 'Tu sector?' : 'Your sector?', range: lang === 'es' ? 'Configurable' : 'Configurable', desc: lang === 'es' ? 'Reglas personalizadas' : 'Custom rules', dot: 'bg-gray-500' },
  ];

  return (
    <div className="space-y-12">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ProofTag
        </div>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          <span className="text-white">{lang === 'es' ? 'Es real' : 'Is your medicine'}</span>
          <br />
          <span className="text-emerald-400">{lang === 'es' ? 'tu medicina?' : 'real?'}</span>
        </h2>
        <p className="text-lg text-gray-400 max-w-2xl mx-auto">
          {t('prooftag.heroSubtitle')}
          <br />
          <span className="text-gray-500">{t('prooftag.heroDesc')}</span>
        </p>
      </div>

      {/* Problem → Solution */}
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-xl font-bold mb-4 text-red-400">{t('prooftag.problem')}</h3>
          <ul className="space-y-3 text-gray-400 text-sm">
            <li className="flex gap-3"><span className="text-red-500">✗</span><span>{lang === 'es' ? 'El 10% de medicamentos en paises en desarrollo son falsificados' : '10% of medicines in developing countries are counterfeit'}</span></li>
            <li className="flex gap-3"><span className="text-red-500">✗</span><span>{lang === 'es' ? 'Las cadenas de frio se rompen sin que nadie lo sepa' : 'Cold chains break without anyone knowing'}</span></li>
            <li className="flex gap-3"><span className="text-red-500">✗</span><span>{lang === 'es' ? 'Los certificados en papel se pueden alterar' : 'Paper certificates can be altered'}</span></li>
            <li className="flex gap-3"><span className="text-red-500">✗</span><span>{lang === 'es' ? 'Verificar un lote puede tardar dias' : 'Verifying a batch can take days'}</span></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl font-bold mb-4 text-emerald-400">{t('prooftag.solution')}</h3>
          <ul className="space-y-3 text-gray-400 text-sm">
            <li className="flex gap-3"><span className="text-emerald-500">✓</span><span>{lang === 'es' ? 'Cada checkpoint en una red publica e inmutable' : 'Every checkpoint on a public, immutable ledger'}</span></li>
            <li className="flex gap-3"><span className="text-emerald-500">✓</span><span>{lang === 'es' ? 'Temperatura y GPS verificados automaticamente' : 'Temperature and GPS verified automatically'}</span></li>
            <li className="flex gap-3"><span className="text-emerald-500">✓</span><span>{lang === 'es' ? 'Prueba matematica: Merkle tree + firma digital' : 'Mathematical proof: Merkle tree + digital signature'}</span></li>
            <li className="flex gap-3"><span className="text-emerald-500">✓</span><span>{lang === 'es' ? 'Verificacion en menos de 2 segundos' : 'Verification in under 2 seconds'}</span></li>
          </ul>
        </div>
      </div>

      {/* Interactive Demo */}
      <div>
        <h3 className="text-2xl font-bold text-center mb-3">{t('prooftag.tryNow')}</h3>
        <p className="text-gray-400 text-center mb-8 max-w-lg mx-auto text-sm">{t('prooftag.tryNowDesc')}</p>

        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {DEMO_PRODUCTS.map((product, idx) => {
            const isSelected = selected === idx;
            const border = product.color === 'emerald' ? 'border-emerald-500/40'
              : product.color === 'yellow' ? 'border-yellow-500/40'
              : 'border-red-500/40';
            return (
              <button
                key={product.id}
                onClick={() => handleDemo(idx)}
                className={`text-left p-5 rounded-xl border transition-all ${
                  isSelected ? `${border} bg-gray-900/80 scale-[1.02]` : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                }`}
              >
                <div className="mb-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${verdictStyle(product.verdict)}`}>
                    <span>{product.icon}</span>
                    <span>{verdictLabel(product.verdict)}</span>
                  </span>
                </div>
                <h4 className="font-semibold text-white mb-1">{product.labelKey}</h4>
                <p className="text-xs text-gray-500 mb-3">{lang === 'es' ? product.descEs : product.descEn}</p>
                <div className="flex items-center justify-between text-[10px] text-gray-600">
                  <span>{product.temp}</span>
                  <span>{product.route}</span>
                </div>
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="text-center py-8">
            <span className="text-gray-400 text-sm">{t('prooftag.verifying')}</span>
          </div>
        )}

        {result && !loading && selected !== null && (
          <div className="max-w-md mx-auto bg-gray-900/60 border border-white/10 rounded-xl p-6 text-center">
            <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border text-xl font-bold mb-4 ${verdictStyle(result.verdict)}`}>
              <span>{DEMO_PRODUCTS[selected].icon}</span>
              <span>{verdictLabel(result.verdict)}</span>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-white/5 rounded-lg p-2.5">
                <div className="text-lg font-bold text-white">{result.checkpoints}</div>
                <div className="text-[10px] text-gray-500">{t('prooftag.checkpoints')}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-2.5">
                <div className={`text-lg font-bold ${result.breaches > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{result.breaches}</div>
                <div className="text-[10px] text-gray-500">{t('prooftag.breaches')}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-2.5">
                <div className="text-lg font-bold text-gray-300">{result.duration}</div>
                <div className="text-[10px] text-gray-500">{t('prooftag.journey')}</div>
              </div>
            </div>
            <div className="text-[10px] text-gray-600 font-mono truncate">
              Merkle: {result.merkleRoot}
            </div>
          </div>
        )}
      </div>

      {/* Sectors */}
      <div>
        <h3 className="text-2xl font-bold text-center mb-3">{t('prooftag.sectors')}</h3>
        <p className="text-gray-400 text-center mb-8 max-w-lg mx-auto text-sm">{t('prooftag.sectorsDesc')}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sectors.map(({ label, range, desc, dot }) => (
            <div key={label} className="bg-white/[0.03] border border-white/10 rounded-lg p-5 hover:border-white/20 hover:bg-white/[0.05] hover:scale-[1.01] transition-all">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-2 h-2 rounded-full ${dot}`} />
                <span className="font-semibold">{label}</span>
              </div>
              <div className="text-xs text-emerald-400 mb-1">{range}</div>
              <div className="text-sm text-gray-500">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center py-8 border-y border-white/5">
        {[
          { value: '< 2s', label: t('prooftag.verification') },
          { value: '~$0.0003', label: t('prooftag.costPerProduct') },
          { value: '33 bytes', label: t('prooftag.checkpointBinary') },
          { value: '7', label: t('prooftag.validationsOnChain') },
        ].map(({ value, label }) => (
          <div key={label}>
            <div className="text-2xl font-bold text-emerald-400">{value}</div>
            <div className="text-sm text-gray-500 mt-1">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
