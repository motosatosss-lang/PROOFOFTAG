'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { PROOFTAG_API_URL } from '@/config/api';

/**
 * /prooftag — Landing Page: "Es real?"
 *
 * PUBLIC — no auth, no sidebar. Standalone landing.
 * ZERO blockchain jargon. Designed for pharma, food, logistics people.
 *
 * Victoria: un no-tecnico entiende que hace ProofTag en 10 segundos.
 * Phase C: interactive demo with 3 pharma scenarios + QR codes.
 */

// ─── Demo Products ───────────────────────────────────────────────

const DEMO_PRODUCTS = [
  {
    id: 'VAX-2026-CLEAN',
    label: 'Vacuna OK',
    desc: '8 checkpoints, cadena de frio perfecta',
    verdict: 'VERIFIED' as const,
    temp: '4.2°C avg',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'emerald',
    icon: '\u2713',
  },
  {
    id: 'VAX-2026-WARN',
    label: 'Vacuna Advertencia',
    desc: 'Temperatura cercana al limite en aduanas',
    verdict: 'PARTIAL' as const,
    temp: '7.8°C pico',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'yellow',
    icon: '\u26A0',
  },
  {
    id: 'VAX-2026-BREACH',
    label: 'Vacuna Comprometida',
    desc: 'Cadena de frio rota — 2 brechas detectadas',
    verdict: 'FAILED' as const,
    temp: '12.3°C pico',
    route: 'Madrid → Barcelona',
    duration: '18h',
    color: 'red',
    icon: '\u2717',
  },
];

type DemoVerdict = 'VERIFIED' | 'PARTIAL' | 'FAILED';

const VERDICT_STYLES: Record<DemoVerdict, { badge: string; label: string }> = {
  VERIFIED: { badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', label: 'VERIFICADO' },
  PARTIAL:  { badge: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40', label: 'PARCIAL' },
  FAILED:   { badge: 'bg-red-500/20 text-red-400 border-red-500/40', label: 'NO CONFORME' },
};

// ─── Live Inline Verification Demo ───────────────────────────────

function InlineDemo() {
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    verdict: DemoVerdict;
    checkpoints: number;
    breaches: number;
    warnings: number;
    duration: string;
    merkleRoot: string;
  } | null>(null);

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
          warnings: data.chain.warningCount,
          duration: `${data.chain.durationHours}h`,
          merkleRoot: data.proof.merkleRoot,
        });
      } else {
        // Fallback to static demo data
        setResult({
          verdict: product.verdict,
          checkpoints: 8,
          breaches: product.verdict === 'FAILED' ? 2 : 0,
          warnings: product.verdict === 'PARTIAL' ? 1 : 0,
          duration: product.duration,
          merkleRoot: 'a1b2c3d4e5f6...demo',
        });
      }
    } catch {
      // Offline fallback
      setResult({
        verdict: product.verdict,
        checkpoints: 8,
        breaches: product.verdict === 'FAILED' ? 2 : 0,
        warnings: product.verdict === 'PARTIAL' ? 1 : 0,
        duration: product.duration,
        merkleRoot: 'a1b2c3d4e5f6...demo',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <section className="max-w-5xl mx-auto px-6 py-20">
      <h2 className="text-3xl font-bold text-center mb-4">Prueba Ahora</h2>
      <p className="text-gray-400 text-center mb-12 max-w-lg mx-auto">
        Tres escenarios reales de una vacuna viajando de Madrid a Barcelona.
        Toca uno para verificar al instante.
      </p>

      {/* Product Cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        {DEMO_PRODUCTS.map((product, idx) => {
          const isSelected = selected === idx;
          const vs = VERDICT_STYLES[product.verdict];
          const borderColor = product.color === 'emerald'
            ? 'border-emerald-500/40'
            : product.color === 'yellow'
              ? 'border-yellow-500/40'
              : 'border-red-500/40';

          return (
            <button
              key={product.id}
              onClick={() => handleDemo(idx)}
              className={`text-left p-5 rounded-xl border transition-all ${
                isSelected
                  ? `${borderColor} bg-gray-900/80 scale-[1.02] shadow-lg`
                  : 'border-gray-800 bg-gray-900/40 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${vs.badge}`}>
                  <span>{product.icon}</span>
                  <span>{vs.label}</span>
                </span>
              </div>
              <h3 className="font-semibold text-white mb-1">{product.label}</h3>
              <p className="text-xs text-gray-500 mb-3">{product.desc}</p>
              <div className="flex items-center justify-between text-[10px] text-gray-600">
                <span>{product.temp}</span>
                <span>{product.route}</span>
              </div>

              {/* QR Code */}
              <div className="mt-4 flex justify-center">
                <div className="bg-white rounded-lg p-2">
                  <QRCodeSVG
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/prooftag/verify?id=${product.id}`}
                    size={80}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#111827"
                  />
                </div>
              </div>
              <p className="text-[10px] text-gray-600 text-center mt-2">Escanea con tu movil</p>
            </button>
          );
        })}
      </div>

      {/* Inline Result */}
      {loading && (
        <div className="max-w-md mx-auto text-center py-8">
          <div className="inline-flex items-center gap-3 text-gray-400">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Verificando...
          </div>
        </div>
      )}

      {result && !loading && selected !== null && (
        <div className="max-w-md mx-auto">
          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-6 text-center">
            {/* Verdict */}
            <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border text-xl font-bold mb-4 ${VERDICT_STYLES[result.verdict].badge}`}>
              <span>{DEMO_PRODUCTS[selected].icon}</span>
              <span>{VERDICT_STYLES[result.verdict].label}</span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-gray-800/50 rounded-lg p-2.5">
                <div className="text-lg font-bold text-white">{result.checkpoints}</div>
                <div className="text-[10px] text-gray-500">Checkpoints</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2.5">
                <div className={`text-lg font-bold ${result.breaches > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {result.breaches}
                </div>
                <div className="text-[10px] text-gray-500">Brechas</div>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2.5">
                <div className="text-lg font-bold text-gray-300">{result.duration}</div>
                <div className="text-[10px] text-gray-500">Trayecto</div>
              </div>
            </div>

            {/* Merkle */}
            <div className="text-[10px] text-gray-600 font-mono truncate mb-4">
              Merkle: {result.merkleRoot}
            </div>

            {/* CTA */}
            <Link
              href={`/prooftag/verify?id=${DEMO_PRODUCTS[selected].id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition"
            >
              Ver detalle completo
              <span>{'\u2192'}</span>
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Main Page ──────────────────────────────────────────────────

export default function ProofTagLandingPage() {
  const [currentYear] = useState(() => new Date().getFullYear());

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-gray-950/80 backdrop-blur-md border-b border-gray-800/50">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 font-bold text-sm">PT</span>
            </div>
            <span className="font-semibold text-gray-200">ProofTag</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#demo" className="text-sm text-gray-400 hover:text-white transition hidden sm:block">Demo</a>
            <a href="#como-funciona" className="text-sm text-gray-400 hover:text-white transition hidden sm:block">Como Funciona</a>
            <Link
              href="/prooftag/verify"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition"
            >
              Verificar
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-14">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/20 via-gray-950 to-gray-950"></div>
        <div className="relative max-w-5xl mx-auto px-6 py-24 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Verificacion en tiempo real
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            <span className="text-white">Es real</span>
            <br />
            <span className="text-emerald-400">tu medicina?</span>
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Escanea. Verifica. Confia.
            <br />
            <span className="text-gray-500">
              Cada producto deja una huella digital imposible de falsificar.
              Sin apps. Sin cuentas. Solo la verdad.
            </span>
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/prooftag/verify"
              className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold text-lg transition shadow-lg shadow-emerald-500/20"
            >
              Verificar un Producto
            </Link>
            <a
              href="#demo"
              className="px-8 py-4 bg-gray-800 hover:bg-gray-700 rounded-xl font-semibold text-lg transition border border-gray-700"
            >
              Ver Demo
            </a>
          </div>
        </div>
      </section>

      {/* Problem → Solution */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold mb-4 text-red-400">El Problema</h2>
            <ul className="space-y-4 text-gray-400">
              <li className="flex gap-3">
                <span className="text-red-500 mt-1 flex-shrink-0">{'\u2717'}</span>
                <span>El 10% de medicamentos en paises en desarrollo son <strong className="text-white">falsificados</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-red-500 mt-1 flex-shrink-0">{'\u2717'}</span>
                <span>Las cadenas de frio se rompen <strong className="text-white">sin que nadie lo sepa</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-red-500 mt-1 flex-shrink-0">{'\u2717'}</span>
                <span>Los certificados en papel se pueden <strong className="text-white">alterar o perder</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-red-500 mt-1 flex-shrink-0">{'\u2717'}</span>
                <span>Verificar un lote puede tardar <strong className="text-white">dias o semanas</strong></span>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-4 text-emerald-400">La Solucion</h2>
            <ul className="space-y-4 text-gray-400">
              <li className="flex gap-3">
                <span className="text-emerald-500 mt-1 flex-shrink-0">{'\u2713'}</span>
                <span>Cada checkpoint se graba en una <strong className="text-white">red publica e inmutable</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 mt-1 flex-shrink-0">{'\u2713'}</span>
                <span>Temperatura y GPS verificados <strong className="text-white">automaticamente</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 mt-1 flex-shrink-0">{'\u2713'}</span>
                <span>Prueba matematica: <strong className="text-white">Merkle tree + firma digital</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 mt-1 flex-shrink-0">{'\u2713'}</span>
                <span>Verificacion en <strong className="text-white">menos de 2 segundos</strong></span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="como-funciona" className="bg-gray-900/50 border-y border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-20">
          <h2 className="text-3xl font-bold text-center mb-12">Como Funciona</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Se registra',
                desc: 'En cada punto de la cadena de suministro (fabrica, almacen, transporte, farmacia), un sensor registra temperatura, ubicacion y hora.',
                icon: '\uD83D\uDCE1',
              },
              {
                step: '2',
                title: 'Se sella',
                desc: 'Los datos se agrupan en un arbol de Merkle y se graban en una transaccion publica. Nadie puede alterarlos despues.',
                icon: '\uD83D\uDD12',
              },
              {
                step: '3',
                title: 'Se verifica',
                desc: 'Escanea el codigo QR del producto. En segundos, ves el trayecto completo: temperaturas, ubicaciones, estado. Sin apps, sin cuentas.',
                icon: '\u2705',
              },
            ].map(({ step, title, desc, icon }) => (
              <div key={step} className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4 text-3xl">
                  {icon}
                </div>
                <div className="text-xs text-emerald-500 font-medium mb-2">PASO {step}</div>
                <h3 className="text-xl font-semibold mb-2">{title}</h3>
                <p className="text-gray-400 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Demo */}
      <div id="demo">
        <InlineDemo />
      </div>

      {/* Verticals */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-4">Sectores</h2>
        <p className="text-gray-400 text-center mb-12 max-w-lg mx-auto">
          ProofTag se adapta a las reglas de cada industria. Los umbrales cambian, la prueba no.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: 'Farmaceutico', range: '2-8°C', desc: 'Vacunas, insulina, biologicos', dotClass: 'bg-emerald-500' },
            { label: 'Alimentario', range: '-2 a 5°C', desc: 'Carne, lacteos, mariscos', dotClass: 'bg-blue-500' },
            { label: 'Quimico', range: '-20 a 40°C', desc: 'Reactivos, materiales peligrosos', dotClass: 'bg-orange-500' },
            { label: 'Lujo', range: 'Autenticidad', desc: 'Relojes, bolsos, vinos', dotClass: 'bg-purple-500' },
            { label: 'Agricultura', range: '0-35°C', desc: 'Semillas, fertilizantes, organicos', dotClass: 'bg-yellow-500' },
            { label: 'Tu sector?', range: 'Configurable', desc: 'Reglas personalizadas por producto', dotClass: 'bg-gray-500' },
          ].map(({ label, range, desc, dotClass }) => (
            <div key={label} className="bg-gray-900/50 border border-gray-800 rounded-lg p-5 hover:border-gray-700 transition">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-2 h-2 rounded-full ${dotClass}`}></div>
                <span className="font-semibold">{label}</span>
              </div>
              <div className="text-xs text-emerald-400 mb-1">{range}</div>
              <div className="text-sm text-gray-500">{desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Numbers */}
      <section className="bg-gray-900/50 border-y border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: '< 2s', label: 'Verificacion' },
              { value: '~$0.0003', label: 'Costo por producto' },
              { value: '33 bytes', label: 'Checkpoint binario' },
              { value: '7', label: 'Validaciones on-chain' },
            ].map(({ value, label }) => (
              <div key={label}>
                <div className="text-2xl md:text-3xl font-bold text-emerald-400">{value}</div>
                <div className="text-sm text-gray-500 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 font-bold text-xs">PT</span>
            </div>
            <span className="text-sm text-gray-400">ProofTag by Carbonchain</span>
          </div>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link href="/prooftag/verify" className="hover:text-emerald-400 transition">Verificar</Link>
            <Link href="/impact" className="hover:text-emerald-400 transition">Impacto</Link>
            <Link href="/chronicle" className="hover:text-emerald-400 transition">Chronicle</Link>
          </div>
          <div className="text-xs text-gray-600">
            Cada dato es verificable. Cada prueba es publica.
          </div>
        </div>
      </footer>
    </div>
  );
}
