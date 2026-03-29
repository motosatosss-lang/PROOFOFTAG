'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

/**
 * CarbonChain Public Website / Landing Page
 *
 * Professional, investor-ready page explaining the CarbonChain protocol.
 * Standalone (no sidebar, no auth). Smooth scroll navigation.
 */

/* ───────── DATA ───────── */

const PROBLEMS = [
  {
    icon: '\u26A0\uFE0F',
    title: 'Double Counting',
    description:
      'The same carbon credit is sold to multiple buyers across fragmented registries. No single source of truth exists.',
  },
  {
    icon: '\u23F3',
    title: 'Slow Verification',
    description:
      'Manual audits take weeks. Paper-based processes create bottlenecks that delay credit issuance by months.',
  },
  {
    icon: '\uD83D\uDCB8',
    title: 'High Costs',
    description:
      'Brokers, verifiers, and middlemen capture 30-40% of credit value before it reaches project developers.',
  },
];

const SOLUTIONS = [
  {
    icon: '\uD83D\uDD12',
    title: 'Immutable Records',
    description:
      'Every sensor reading is Merkle-proven and written to BSV. Impossible to fake, trivial to verify.',
  },
  {
    icon: '\u26A1',
    title: 'Real-Time Verification',
    description:
      '60+ TPS sustained. Sub-second proof generation via Zig Merkle Engine. No waiting, no paperwork.',
  },
  {
    icon: '\uD83E\uDD1D',
    title: 'Direct Market',
    description:
      'P2P marketplace with atomic swaps. 1% protocol fee vs 30-40% traditional. Value stays with producers.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Measure',
    description:
      'IoT sensors worldwide capture CO2 concentration, temperature, and humidity in real time.',
  },
  {
    num: '02',
    title: 'Verify',
    description:
      'The Oracle validates each reading, detects anomalies, and builds cryptographic Merkle proofs.',
  },
  {
    num: '03',
    title: 'Tokenize',
    description:
      'Every 1,000 verified readings are aggregated into a single CarbonToken on BSV blockchain.',
  },
  {
    num: '04',
    title: 'Trade',
    description:
      'Tokens are listed on the marketplace. Buyers retire credits for verified carbon offsets.',
  },
];

const STATS = [
  { value: '60+', label: 'TPS', sub: 'Transactions per second' },
  { value: '1,800+', label: 'Stress Test TXs', sub: 'Validated in 30 seconds' },
  { value: '20', label: 'Sensor Stations', sub: 'Global coverage' },
  { value: '90%', label: 'Cost Reduction', sub: 'vs traditional verification' },
  { value: '$100B', label: 'Addressable Market', sub: 'Voluntary carbon credits' },
];

const TECH = [
  {
    title: 'BSV Blockchain',
    description: 'Scalable UTXO model with low fees and unbounded OP_RETURN data.',
  },
  {
    title: 'sCrypt Smart Contracts',
    description: 'CarbonToken + CarbonMarket with integrated FeeEngine.',
  },
  {
    title: 'Zig Merkle Engine',
    description: '27M hashes/sec. Sub-millisecond proof generation. 189KB binary.',
  },
  {
    title: 'Chronicle Opcodes',
    description: '16.5% smaller scripts. On-chain string slicing and Merkle verification.',
  },
  {
    title: 'Real-Time Oracle',
    description: 'WebSocket push. Worker threads. 200+ TPS capacity with UTXO fan-out.',
  },
  {
    title: 'MAP Protocol',
    description: 'Every TX tagged app=carbonchain. Indexed on bsv.lol, publicly verifiable.',
  },
];

interface RoadmapEntry {
  quarter: string;
  title: string;
  done: boolean;
  next?: boolean;
}

const ROADMAP: RoadmapEntry[] = [
  { quarter: 'Q1 2026', title: 'Oracle MVP + 60 TPS', done: true },
  { quarter: 'Q1 2026', title: 'Marketplace + Treasury', done: true },
  { quarter: 'Q1 2026', title: '1,000 TPS + Zig Engine', done: true },
  { quarter: 'Q2 2026', title: 'Chronicle Launch + MainNet Deploy', done: false, next: true },
  { quarter: 'Q2 2026', title: 'Real IoT Sensors + AutoMinter', done: false },
  { quarter: 'Q3 2026', title: 'Enterprise Partnerships', done: false },
  { quarter: 'Q4 2026', title: 'Teranode 10,000+ TPS', done: false },
];

const FOOTER_LINKS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'Impact', href: '/impact' },
  { label: 'Chronicle', href: '/chronicle' },
  { label: 'Whitepaper', href: '/docs/whitepaper' },
];

/* ───────── FADE-IN ON SCROLL ───────── */

function useFadeInOnScroll() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('opacity-100', 'translate-y-0');
            entry.target.classList.remove('opacity-0', 'translate-y-8');
          }
        });
      },
      { threshold: 0.12 },
    );

    const children = el.querySelectorAll('[data-fade]');
    children.forEach((child) => observer.observe(child));

    return () => observer.disconnect();
  }, []);

  return ref;
}

/* ───────── PAGE ───────── */

export default function WebLandingPage() {
  const fadeRef = useFadeInOnScroll();

  return (
    <div ref={fadeRef} className="min-h-screen bg-gray-950 text-white scroll-smooth">
      {/* ===== NAV ===== */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <a href="#hero" className="text-lg font-bold tracking-tight">
            <span className="text-emerald-400">Carbon</span>Chain
          </a>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-400">
            <a href="#problem" className="hover:text-white transition-colors">Problem</a>
            <a href="#solution" className="hover:text-white transition-colors">Solution</a>
            <a href="#how" className="hover:text-white transition-colors">How It Works</a>
            <a href="#tech" className="hover:text-white transition-colors">Technology</a>
            <a href="#roadmap" className="hover:text-white transition-colors">Roadmap</a>
            <Link
              href="/impact"
              className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-500 transition-colors"
            >
              Live Data
            </Link>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section
        id="hero"
        className="relative min-h-screen flex items-center justify-center overflow-hidden pt-14"
      >
        {/* Animated gradient background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(16,185,129,0.08) 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950 via-transparent to-gray-950" />

        <div className="relative max-w-5xl mx-auto px-6 text-center">
          {/* Badge */}
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm text-emerald-400">Built on BSV Blockchain</span>
          </div>

          {/* Logo text */}
          <h1
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-100 text-6xl md:text-8xl font-black tracking-tight mb-6"
          >
            <span
              className="text-emerald-400"
              style={{ textShadow: '0 0 60px rgba(16,185,129,0.3), 0 0 120px rgba(16,185,129,0.1)' }}
            >
              Carbon
            </span>
            <span className="text-white">Chain</span>
          </h1>

          {/* Tagline */}
          <p
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-200 text-xl md:text-2xl text-gray-300 font-medium mb-3 max-w-3xl mx-auto"
          >
            Carbon Credits on Blockchain.{' '}
            <span className="text-emerald-400">Verified.</span>{' '}
            <span className="text-emerald-400">Transparent.</span>{' '}
            <span className="text-emerald-400">Unstoppable.</span>
          </p>

          <p
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-300 text-base md:text-lg text-gray-500 mb-10"
          >
            The first industrial-scale carbon credit protocol on BSV
          </p>

          {/* CTAs */}
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-[400ms] flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              href="/impact"
              className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 text-white rounded-xl font-semibold text-base hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-500/20"
            >
              View Live Data
            </Link>
            <Link
              href="/marketplace"
              className="w-full sm:w-auto px-8 py-3.5 bg-white/5 border border-white/10 text-white rounded-xl font-semibold text-base hover:bg-white/10 transition-colors"
            >
              Explore Marketplace
            </Link>
          </div>

          {/* Scroll hint */}
          <div className="mt-20 animate-bounce text-gray-600 text-2xl">
            <a href="#problem" aria-label="Scroll down">{'\u2193'}</a>
          </div>
        </div>
      </section>

      {/* ===== PROBLEM ===== */}
      <section id="problem" className="max-w-5xl mx-auto px-6 py-24">
        <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
          <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
            The Problem
          </p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            The $100B carbon market is <span className="text-red-400">broken</span>
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            Fraud, inefficiency, and rent-seeking middlemen undermine the world&apos;s most important
            environmental mechanism.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROBLEMS.map((p, i) => (
            <div
              key={p.title}
              data-fade
              className={`opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-red-500/30 transition-colors`}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              <div className="text-4xl mb-4">{p.icon}</div>
              <h3 className="text-lg font-bold text-white mb-2">{p.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== SOLUTION ===== */}
      <section id="solution" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              The Solution
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Every sensor reading. Every credit.{' '}
              <span className="text-emerald-400">On-chain.</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              CarbonChain replaces trust with cryptographic proof. No middlemen, no delays, no fraud.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {SOLUTIONS.map((s, i) => (
              <div
                key={s.title}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                <div className="text-4xl mb-4">{s.icon}</div>
                <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>

          {/* Flow diagram */}
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-300 bg-gray-900/50 border border-gray-800 rounded-2xl p-8"
          >
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-0 text-sm">
              {['Sensor', 'Oracle', 'Blockchain', 'Token', 'Market'].map((step, i) => (
                <div key={step} className="flex items-center gap-3">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2 text-emerald-400 font-semibold whitespace-nowrap">
                    {step}
                  </div>
                  {i < 4 && (
                    <span className="text-gray-600 hidden sm:inline">{'\u2192'}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              How It Works
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              From sensor to marketplace
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Four steps. Fully automated. Cryptographically verified at every stage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((step, i) => (
              <div
                key={step.num}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 relative"
                style={{ transitionDelay: `${i * 150}ms` }}
              >
                <div className="text-6xl font-black text-emerald-500/10 mb-2">{step.num}</div>
                <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== NUMBERS ===== */}
      <section id="numbers" className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              By The Numbers
            </p>
            <h2 className="text-3xl md:text-5xl font-bold">
              Built and <span className="text-emerald-400">proven</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {STATS.map((stat, i) => (
              <div
                key={stat.label}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center hover:border-emerald-500/20 transition-colors"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <p className="text-3xl md:text-4xl font-black text-emerald-400 mb-1">
                  {stat.value}
                </p>
                <p className="text-sm font-semibold text-white">{stat.label}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== TECHNOLOGY ===== */}
      <section id="tech" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              Technology
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Built on BSV with <span className="text-emerald-400">Chronicle</span> opcodes
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Purpose-built infrastructure for industrial-scale environmental data.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TECH.map((t, i) => (
              <div
                key={t.title}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <h3 className="text-base font-bold text-white mb-2">{t.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{t.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== ROADMAP ===== */}
      <section id="roadmap" className="border-t border-white/5">
        <div className="max-w-4xl mx-auto px-6 py-24">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16">
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              Roadmap
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              From MVP to <span className="text-emerald-400">global scale</span>
            </h2>
          </div>

          <div className="relative max-w-xl mx-auto">
            {/* Vertical line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-800" />

            <div className="space-y-8">
              {ROADMAP.map((entry, i) => {
                const dotColor = entry.done
                  ? 'bg-emerald-500'
                  : entry.next
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-gray-600';
                const textColor = entry.done
                  ? 'text-emerald-400'
                  : entry.next
                    ? 'text-amber-400'
                    : 'text-gray-500';

                return (
                  <div
                    key={i}
                    data-fade
                    className="opacity-0 translate-y-8 transition-all duration-700 relative pl-12"
                    style={{ transitionDelay: `${i * 80}ms` }}
                  >
                    <div
                      className={`absolute left-2.5 top-1 w-3 h-3 rounded-full ${dotColor} ring-4 ring-gray-950`}
                    />
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs text-gray-600 font-mono whitespace-nowrap">
                        {entry.quarter}
                      </span>
                      <p className={`text-sm font-bold ${textColor}`}>
                        {entry.title}
                        {entry.done && (
                          <span className="ml-2 text-xs text-emerald-500/60">{'\u2713'}</span>
                        )}
                        {entry.next && (
                          <span className="ml-2 text-xs bg-amber-400/10 text-amber-400 border border-amber-400/20 rounded px-1.5 py-0.5">
                            NEXT
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section id="cta" className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-3xl mx-auto px-6 py-24 text-center">
          <div data-fade className="opacity-0 translate-y-8 transition-all duration-700">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Be part of the <span className="text-emerald-400">carbon revolution</span>
            </h2>
            <p className="text-gray-500 mb-10 max-w-xl mx-auto">
              Stay updated on CarbonChain&apos;s progress. Get notified when we launch on MainNet.
            </p>

            {/* Email signup */}
            <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto mb-12">
              <input
                type="email"
                placeholder="you@company.com"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 text-sm"
              />
              <button
                type="button"
                className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold text-sm hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-500/20"
              >
                Get Notified
              </button>
            </div>

            {/* Links */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                GitHub
              </a>
              <Link
                href="/docs/whitepaper"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Whitepaper
              </Link>
              <Link
                href="/"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Live Dashboard
              </Link>
              <Link
                href="/impact"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Impact
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/5 bg-gray-950">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Logo */}
            <div className="text-lg font-bold tracking-tight">
              <span className="text-emerald-400">Carbon</span>
              <span className="text-white">Chain</span>
            </div>

            {/* Links */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="hover:text-white transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-xs text-emerald-400">Powered by BSV Chronicle</span>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-gray-600">
            <p>&copy; 2026 CarbonChain. All rights reserved.</p>
            <p className="mt-1">
              Public page &mdash; no wallet or authentication required
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
