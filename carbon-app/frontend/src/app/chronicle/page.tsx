'use client';

/**
 * Chronicle: Public countdown page for BSV Chronicle activation.
 *
 * Standalone landing page (no sidebar, no auth).
 * Shows countdown, benefits, readiness checklist, timeline, and stats.
 */

import ChronicleCountdown from '@/components/ChronicleCountdown';

const TARGET_BLOCK = 943816;

interface BenefitCard {
  icon: string;
  title: string;
  description: string;
  before: string;
  after: string;
}

const BENEFITS: BenefitCard[] = [
  {
    icon: '\u2702\uFE0F',
    title: 'Smaller Transactions',
    description:
      'OP_SUBSTR, OP_LEFT, and OP_RIGHT allow on-chain string slicing, eliminating redundant data in scripts.',
    before: '~350 bytes/TX',
    after: '~195 bytes/TX (-16.5%)',
  },
  {
    icon: '\u26A1',
    title: 'Faster Verification',
    description:
      'OP_LSHIFTNUM enables O(log n) Merkle proof verification directly on-chain, replacing O(n) loops.',
    before: 'O(n) linear scan',
    after: 'O(log n) Merkle proof',
  },
  {
    icon: '\uD83D\uDCB0',
    title: 'Lower Costs',
    description:
      'Compact binary OP_RETURN payloads combined with Chronicle opcodes cut fees by 75%.',
    before: '~385 sats/TX',
    after: '~98 sats/TX (-75%)',
  },
];

interface ReadinessItem {
  label: string;
  detail: string;
}

const READINESS: ReadinessItem[] = [
  { label: 'Smart Contracts', detail: 'CarbonToken + CarbonMarket' },
  { label: 'Oracle Engine', detail: '1,000 TPS tested' },
  { label: 'Zig Merkle Engine', detail: 'Sub-millisecond proofs' },
  { label: 'MainNet Broadcaster', detail: 'Gorilla Pool ARC' },
  { label: 'AutoMinter', detail: '1,000 readings = 1 token' },
  { label: 'Real Data Pipeline', detail: 'OpenAQ + MQTT + HTTP' },
];

interface TimelineEntry {
  label: string;
  status: 'completed' | 'target' | 'upcoming';
  detail?: string;
}

const TIMELINE: TimelineEntry[] = [
  { label: 'Phase 1\u20138', status: 'completed', detail: 'Contracts, Oracle, Fan-Out, Marketplace, Optimization, Identity, Docs, Scale' },
  { label: 'Chronicle Activation', status: 'target', detail: 'Block 943,816' },
  { label: 'First Blood', status: 'upcoming', detail: 'First Chronicle TX on MainNet' },
  { label: 'CarbonToken Deploy', status: 'upcoming', detail: 'Smart contract on MainNet' },
  { label: 'Real Data', status: 'upcoming', detail: 'IoT sensors live' },
  { label: 'Marketplace', status: 'upcoming', detail: 'Carbon credit trading' },
];

const STATS_BAR = [
  '60+ TPS Tested',
  '1,800 TX Stress Test',
  '90% Cost Reduction',
  '$100B Market',
];

export default function ChroniclePage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white scroll-smooth">
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden" id="hero">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/50 to-gray-950" />
        <div className="relative max-w-5xl mx-auto px-6 py-24 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm text-emerald-400">BSV MainNet Upgrade</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-4">
            <span className="text-emerald-400">CHRONICLE</span>{' '}
            <span className="text-white">IS COMING</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 mb-10">
            BSV&apos;s biggest upgrade. CarbonChain is ready.
          </p>

          {/* ChronicleCountdown full mode */}
          <div className="max-w-3xl mx-auto">
            <ChronicleCountdown targetBlock={TARGET_BLOCK} />
          </div>

          {/* Scroll hint */}
          <div className="mt-16 animate-bounce text-gray-600 text-2xl">
            <a href="#what-changes" aria-label="Scroll down">{'\u2193'}</a>
          </div>
        </div>
      </section>

      {/* ===== WHAT CHANGES ===== */}
      <section className="max-w-5xl mx-auto px-6 py-20" id="what-changes">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">
          What Changes
        </h2>
        <p className="text-center text-gray-500 mb-12 max-w-2xl mx-auto">
          Chronicle restores powerful opcodes to BSV Script, enabling
          on-chain data manipulation that was previously impossible.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors"
            >
              <div className="text-4xl mb-4">{b.icon}</div>
              <h3 className="text-lg font-bold text-white mb-2">{b.title}</h3>
              <p className="text-sm text-gray-400 mb-4">{b.description}</p>
              <div className="bg-gray-800 rounded-lg p-3 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-red-400">Before</span>
                  <span className="text-gray-300 font-mono">{b.before}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-emerald-400">After</span>
                  <span className="text-emerald-300 font-mono">{b.after}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== READINESS ===== */}
      <section className="max-w-4xl mx-auto px-6 py-20 border-t border-white/5" id="readiness">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">
          CarbonChain Readiness
        </h2>
        <p className="text-center text-gray-500 mb-12">
          Every subsystem has been built and tested. We are ready for Chronicle.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
          {READINESS.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-3 bg-gray-900 border border-gray-800 rounded-xl p-4"
            >
              <span className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm font-bold">
                {'\u2713'}
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="text-xs text-gray-500">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== TIMELINE ===== */}
      <section className="max-w-4xl mx-auto px-6 py-20 border-t border-white/5" id="timeline">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">
          Timeline
        </h2>
        <p className="text-center text-gray-500 mb-12">
          From genesis to global carbon marketplace.
        </p>

        <div className="relative max-w-xl mx-auto">
          {/* Vertical line */}
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-800" />

          <div className="space-y-8">
            {TIMELINE.map((entry, i) => {
              const dotColor =
                entry.status === 'completed'
                  ? 'bg-emerald-500'
                  : entry.status === 'target'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-gray-600';

              const textColor =
                entry.status === 'completed'
                  ? 'text-emerald-400'
                  : entry.status === 'target'
                    ? 'text-amber-400'
                    : 'text-gray-500';

              return (
                <div key={i} className="relative pl-12">
                  {/* Dot */}
                  <div
                    className={`absolute left-2.5 top-1 w-3 h-3 rounded-full ${dotColor} ring-4 ring-gray-950`}
                  />
                  <p className={`text-sm font-bold ${textColor}`}>
                    {entry.label}
                  </p>
                  {entry.detail && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {entry.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="border-t border-white/5 bg-gray-900/50">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS_BAR.map((stat) => (
              <div key={stat}>
                <p className="text-lg md:text-xl font-bold text-emerald-400">
                  {stat.split(' ').slice(0, -1).join(' ')}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {stat.split(' ').slice(-1)[0]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/5 py-8 text-center">
        <p className="text-sm text-gray-500">
          <span className="text-emerald-400 font-semibold">CarbonChain</span>
          {' \u2014 Powered by BSV Chronicle'}
        </p>
        <p className="text-xs text-gray-600 mt-1">
          Public page \u2014 no wallet or authentication required
        </p>
      </footer>
    </div>
  );
}
