'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

/**
 * CarbonChain MRV Product Page
 *
 * B2B landing page for environmental evidence infrastructure.
 * Target audience: plant managers, ESG officers, auditors, supply chain.
 * Professional tone — evidence-focused, not crypto-focused.
 */

/* ───────── DATA ───────── */

const PAIN_POINTS = [
  {
    title: 'Unverifiable',
    description:
      'Excel files can be edited. Databases can be altered. Who proves the data is real?',
  },
  {
    title: 'Disconnected',
    description:
      'Sensors produce data, but there is no chain of custody from measurement to report.',
  },
  {
    title: 'Audit-fragile',
    description:
      'When regulators ask for proof, you scramble to reconstruct what happened months ago.',
  },
];

const CAPABILITIES = [
  {
    icon: 'S',
    title: 'Sensor Registry',
    description:
      'Every device registered, tracked, and auditable. Full lifecycle management from installation to decommission.',
  },
  {
    icon: 'V',
    title: 'Automatic Validation',
    description:
      'Physical range checks, deduplication, and anomaly detection. Bad data is flagged before it enters the record.',
  },
  {
    icon: 'E',
    title: 'Immutable Evidence',
    description:
      'Every reading timestamped and anchored to public infrastructure. No single party can alter the record.',
  },
  {
    icon: 'A',
    title: 'Attestation on Demand',
    description:
      'Generate verifiable proof documents for any period, any sensor. Ready for auditors in seconds.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Connect your sensors',
    description:
      'MQTT, HTTP, or API. We support any device that produces environmental readings.',
  },
  {
    num: '02',
    title: 'We validate automatically',
    description:
      'Every reading checked against physical rules. Anomalies detected and flagged in real time.',
  },
  {
    num: '03',
    title: 'Data gets anchored',
    description:
      'Immutable timestamp on public infrastructure. No single party controls the evidence.',
  },
  {
    num: '04',
    title: 'Request attestation',
    description:
      'For any period, sensor, or facility. Generate compliance-ready documents instantly.',
  },
  {
    num: '05',
    title: 'Verify independently',
    description:
      'Anyone can check. No trust required. Share a link, and stakeholders verify themselves.',
  },
];

const USE_CASES = [
  {
    title: 'Industrial Compliance',
    description:
      'Prove environmental conditions during production. Continuous monitoring with tamper-proof records for regulators.',
    audience: 'Plant Managers',
  },
  {
    title: 'ESG Reporting',
    description:
      'Back your sustainability claims with verifiable evidence. Move from self-reported data to independently provable facts.',
    audience: 'ESG Officers',
  },
  {
    title: 'Supply Chain',
    description:
      'Trace environmental conditions through logistics. From warehouse to delivery, every reading documented.',
    audience: 'Supply Chain Managers',
  },
  {
    title: 'Smart City',
    description:
      'Transparent public air quality monitoring. Citizens and agencies can verify the same data independently.',
    audience: 'City Administrators',
  },
];

const EVIDENCE_PACK = [
  'Sensor registration and calibration records',
  'Validated reading history with integrity proofs',
  'Integrity audit reports (automated)',
  'Downloadable attestation documents (HTML/PDF)',
  'Public verification page for stakeholders',
  'API access for system integration',
];

const TRUST_PILLARS = [
  {
    title: 'Open verification',
    description:
      'Any reading verifiable by anyone, anytime. No vendor lock-in, no gatekeepers. The proof stands on its own.',
  },
  {
    title: 'Self-auditing',
    description:
      '6 continuous integrity checks running 24/7. Anomaly detection, range validation, deduplication, replay protection, rate limiting, and hash-chain verification.',
  },
  {
    title: 'Hash-chain logging',
    description:
      'Every operation logged with tamper-evident chain. If anything changes, the chain breaks and the system flags it immediately.',
  },
];

const NAV_ITEMS = [
  { label: 'Problem', href: '#problem' },
  { label: 'Solution', href: '#solution' },
  { label: 'How It Works', href: '#how' },
  { label: 'Use Cases', href: '#use-cases' },
  { label: 'Trust', href: '#trust' },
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

export default function MrvPage() {
  const fadeRef = useFadeInOnScroll();

  return (
    <div ref={fadeRef} className="min-h-screen bg-gray-950 text-white scroll-smooth">
      {/* ===== NAV ===== */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <a href="#hero" className="text-lg font-bold tracking-tight">
            <span className="text-emerald-400">Carbon</span>Chain
            <span className="text-xs text-gray-500 ml-2 font-normal">MRV</span>
          </a>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-400">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-500 transition-colors"
            >
              Request Demo
            </a>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section
        id="hero"
        className="relative min-h-screen flex items-center justify-center overflow-hidden pt-14"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(16,185,129,0.08) 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950 via-transparent to-gray-950" />

        <div className="relative max-w-5xl mx-auto px-6 text-center">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm text-emerald-400">
              Measurement, Reporting, Verification
            </span>
          </div>

          <h1
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-100 text-5xl md:text-7xl font-black tracking-tight mb-6"
          >
            Environmental Evidence{' '}
            <span
              className="text-emerald-400"
              style={{
                textShadow:
                  '0 0 60px rgba(16,185,129,0.3), 0 0 120px rgba(16,185,129,0.1)',
              }}
            >
              You Can Prove
            </span>
          </h1>

          <p
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-200 text-lg md:text-xl text-gray-300 font-medium mb-4 max-w-3xl mx-auto leading-relaxed"
          >
            Verifiable, immutable, auditable. CarbonChain provides tamper-proof
            environmental data for compliance, reporting, and audits.
          </p>

          <p
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-300 text-base text-gray-500 mb-10 max-w-2xl mx-auto"
          >
            Sistema de evidencia ambiental inalterable para auditoria y reporting.
          </p>

          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-[400ms] flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <a
              href="#contact"
              className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 text-white rounded-xl font-semibold text-base hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-500/20"
            >
              Request Demo
            </a>
            <Link
              href="/impact"
              className="w-full sm:w-auto px-8 py-3.5 bg-white/5 border border-white/10 text-white rounded-xl font-semibold text-base hover:bg-white/10 transition-colors"
            >
              View Live Verification
            </Link>
          </div>

          <div className="mt-20 animate-bounce text-gray-600 text-2xl">
            <a href="#problem" aria-label="Scroll down">{'\u2193'}</a>
          </div>
        </div>
      </section>

      {/* ===== THE PROBLEM ===== */}
      <section id="problem" className="max-w-5xl mx-auto px-6 py-24">
        <div
          data-fade
          className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16"
        >
          <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
            The Problem
          </p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Your environmental data lives in spreadsheets.{' '}
            <span className="text-red-400">That&apos;s a liability.</span>
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            When compliance depends on data integrity, editable files are not evidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PAIN_POINTS.map((p, i) => (
            <div
              key={p.title}
              data-fade
              className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-red-500/30 transition-colors"
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
                <span className="text-red-400 font-bold text-sm">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{p.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                {p.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== THE SOLUTION ===== */}
      <section id="solution" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16"
          >
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              The Solution
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              CarbonChain MRV:{' '}
              <span className="text-emerald-400">
                Measurement, Reporting, Verification
              </span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              One system for environmental evidence. From sensor to audit report.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CAPABILITIES.map((c, i) => (
              <div
                key={c.title}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-emerald-400 font-bold text-sm">
                      {c.icon}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white mb-2">
                      {c.title}
                    </h3>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      {c.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how" className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16"
          >
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              How It Works
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Five steps to{' '}
              <span className="text-emerald-400">provable evidence</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              No new hardware required. No IT project. Connect your existing
              sensors and start generating verifiable records.
            </p>
          </div>

          <div className="relative max-w-3xl mx-auto">
            {/* Vertical line */}
            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-emerald-500/20" />

            <div className="space-y-10">
              {STEPS.map((step, i) => (
                <div
                  key={step.num}
                  data-fade
                  className="opacity-0 translate-y-8 transition-all duration-700 relative pl-16"
                  style={{ transitionDelay: `${i * 120}ms` }}
                >
                  <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                    <span className="text-emerald-400 font-bold text-xs">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">
                    {step.title}
                  </h3>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== USE CASES ===== */}
      <section id="use-cases" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16"
          >
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              Use Cases
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Built for teams that need{' '}
              <span className="text-emerald-400">proof, not promises</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {USE_CASES.map((uc, i) => (
              <div
                key={uc.title}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-4">
                  <span className="text-xs text-emerald-400 font-medium">
                    {uc.audience}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">
                  {uc.title}
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  {uc.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== WHAT YOU GET ===== */}
      <section id="deliverables" className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div
              data-fade
              className="opacity-0 translate-y-8 transition-all duration-700"
            >
              <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
                What You Get
              </p>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                A complete{' '}
                <span className="text-emerald-400">evidence pack</span>
              </h2>
              <p className="text-gray-500 mb-8">
                Everything your compliance team, auditors, and stakeholders need
                in one place.
              </p>
            </div>

            <div
              data-fade
              className="opacity-0 translate-y-8 transition-all duration-700 delay-200"
            >
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  Evidence Pack Contents
                </h3>
                <ul className="space-y-3">
                  {EVIDENCE_PACK.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 text-sm"
                    >
                      <span className="text-emerald-400 mt-0.5 flex-shrink-0">
                        {'\u2713'}
                      </span>
                      <span className="text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== TRUST ===== */}
      <section id="trust" className="border-t border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-24">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-16"
          >
            <p className="text-sm text-emerald-400 font-semibold tracking-widest uppercase mb-3">
              Trust Model
            </p>
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              We don&apos;t ask for trust.{' '}
              <span className="text-emerald-400">We provide proof.</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Every component of the system is designed to be independently
              verifiable.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRUST_PILLARS.map((pillar, i) => (
              <div
                key={pillar.title}
                data-fade
                className="opacity-0 translate-y-8 transition-all duration-700 bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                  <span className="text-emerald-400 font-bold text-sm">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>

          {/* Technical note — the ONE mention of blockchain */}
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-300 mt-10 bg-gray-900/50 border border-gray-800 rounded-2xl p-6 text-center"
          >
            <p className="text-xs text-gray-500 max-w-2xl mx-auto">
              Technical detail: evidence anchoring uses public blockchain
              infrastructure (BSV) for timestamping and integrity verification.
              This ensures no single party &mdash; including CarbonChain &mdash;
              can alter records after they are created.
            </p>
          </div>
        </div>
      </section>

      {/* ===== CTA / CONTACT ===== */}
      <section id="contact" className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-3xl mx-auto px-6 py-24">
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 text-center mb-12"
          >
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Start with a pilot.{' '}
              <span className="text-emerald-400">See the evidence.</span>
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Connect a few sensors, run for 30 days, and judge the output
              yourself. No commitment, no vendor lock-in.
            </p>
          </div>

          {/* Contact form placeholder */}
          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-200 bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-8"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                placeholder="Name"
                className="bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 text-sm"
              />
              <input
                type="text"
                placeholder="Company"
                className="bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 text-sm"
              />
            </div>
            <input
              type="email"
              placeholder="Work email"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 text-sm mb-4"
            />
            <textarea
              placeholder="Tell us about your use case (optional)"
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 text-sm mb-4 resize-none"
            />
            <button
              type="button"
              className="w-full px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold text-sm hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-500/20"
            >
              Request Demo
            </button>
          </div>

          <div
            data-fade
            className="opacity-0 translate-y-8 transition-all duration-700 delay-300 text-center"
          >
            <Link
              href="/impact"
              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Or verify existing data now {'\u2192'}
            </Link>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/5 bg-gray-950">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="text-lg font-bold tracking-tight">
              <span className="text-emerald-400">Carbon</span>
              <span className="text-white">Chain</span>
            </div>
            <p className="text-sm text-gray-500">
              Environmental Evidence Infrastructure
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-gray-600">
            <p>&copy; 2026 CarbonChain. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
