'use client';

import { useState } from 'react';

/**
 * About: CarbonChain public "About" page.
 *
 * Sections: Mission, Architecture, Chronicle, Economics, Security, Open Data.
 * Dark theme (gray-950) + emerald accents (#10B981).
 * No auth required — public landing page.
 */

const SECTIONS = [
  { id: 'mission', label: 'Mission' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'chronicle', label: 'Chronicle' },
  { id: 'economics', label: 'Economics' },
  { id: 'security', label: 'Security' },
  { id: 'opendata', label: 'Open Data' },
] as const;

/* ── ROI table data ── */
const ROI_TABLE = [
  { tps: 10, txDay: '864,000', feesDay: '~0.086 BSV', feesMonth: '~2.6 BSV', feesYear: '~31 BSV' },
  { tps: 60, txDay: '5,184,000', feesDay: '~0.52 BSV', feesMonth: '~15.5 BSV', feesYear: '~189 BSV' },
  { tps: 100, txDay: '8,640,000', feesDay: '~0.86 BSV', feesMonth: '~25.9 BSV', feesYear: '~315 BSV' },
  { tps: 1000, txDay: '86,400,000', feesDay: '~8.6 BSV', feesMonth: '~259 BSV', feesYear: '~3,150 BSV' },
];

/* ── Architecture diagram nodes ── */
const ARCH_NODES: { name: string; desc: string }[] = [
  { name: 'IoT Sensors', desc: 'Physical and virtual sensors measuring CO2 ppm, temperature, humidity, and GPS coordinates across 20+ global locations.' },
  { name: 'Oracle Engine', desc: 'High-throughput Node.js engine processing sensor readings at up to 1,000 TPS with Worker Threads and UTXO fan-out.' },
  { name: 'Zig Merkle', desc: 'Native Zig crypto engine: SHA-256 at 27M ops/s, sub-microsecond Merkle tree construction. 9-12x faster than Node.js.' },
  { name: 'Verification', desc: 'Individual readings verifiable via Merkle proofs without exposing other data. Certificates signed with HMAC-SHA256.' },
  { name: 'Certificates', desc: 'Publicly verifiable impact certificates with Merkle proof, Chronicle opcodes, and on-chain TXID reference.' },
  { name: 'BSV Blockchain', desc: 'Immutable ledger with MAP protocol tagging. Every TX indexed by bsv.lol under the CARBONCHAIN app prefix.' },
  { name: 'CarbonToken', desc: 'sCrypt smart contract with FeeEngine: mint, transfer, retire, split, and marketplace operations on-chain.' },
  { name: 'Marketplace', desc: 'Peer-to-peer carbon credit trading with atomic buy (1% fee), cancel, and Merkle-verified credit provenance.' },
  { name: 'Retirement', desc: 'Permanent retirement of carbon credits on-chain. Once retired, credits are provably burned and cannot be re-traded.' },
];

/* ── Chronicle opcodes ── */
const OPCODES = [
  { code: 'OP_SUBSTR', use: 'Extract specific fields from OP_RETURN data without full deserialization' },
  { code: 'OP_LSHIFTNUM', use: 'Efficient bit manipulation for compact binary payloads (91-byte headers)' },
  { code: 'OP_2MUL', use: 'Double precision arithmetic for fee calculations without overflow risk' },
  { code: 'OP_2DIV', use: 'Half precision division for split operations in FeeEngine' },
  { code: 'OP_LEFT', use: 'Extract left portion of Merkle proof nodes for tree traversal' },
  { code: 'OP_RIGHT', use: 'Extract right portion of Merkle proof nodes for verification' },
];

const CHRONICLE_COMPARISON = [
  { metric: 'Script size', before: '~520 bytes', after: '~434 bytes', improvement: '-16.5%' },
  { metric: 'Fee per TX', before: '~385 sats', after: '~98 sats', improvement: '-74.5%' },
  { metric: 'On-chain verification', before: 'Limited (no substr)', after: 'Full Merkle verify', improvement: 'Unlocked' },
  { metric: 'Compact OP_RETURN', before: 'Text-based (~240B)', after: 'Binary (~80B)', improvement: '-66.7%' },
];

/* ── Security features ── */
const SECURITY_FEATURES = [
  {
    title: 'SecurityGuard',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    items: [
      'Replay attack protection: 500K TXID dedup set with FIFO pruning',
      'Duplicate data detection: hash-based dedup with 5s window per sensor',
      'Data anomaly ranges: CO2 200-800 ppm, Temp -50/+60C, Humidity 0-100%',
      'Rate limiting: max 15 TX/s per sensor device',
    ],
  },
  {
    title: 'CircuitBreaker',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.412 15.655L9.75 21.75l3.745-4.012M9.257 13.5H3.75l2.659-2.849m2.048-2.194L14.25 2.25 12 10.5h8.25l-4.707 5.043M8.457 8.457L3 3" />
      </svg>
    ),
    items: [
      'Treasury drop: trips if balance drops >20% in monitoring window',
      'Error rate: trips if >10% of TXs fail within sampling period',
      'TPS collapse: trips if 0 TXs processed for >30 seconds',
      'Memory pressure: trips if heap usage exceeds 1024 MB',
      'States: CLOSED → OPEN → HALF_OPEN → CLOSED (60s cooldown)',
    ],
  },
  {
    title: 'Audit Trail',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    ),
    items: [
      'SHA-256 hash-chain: every batch links to previous via aggregate hash',
      'JSONL persistence: append-only log with 1s flush batching',
      'Tamper-evident: any modification breaks the hash chain',
      'Black box logging: Timestamp | MerkleRoot | TXID | Zig_Latency_ns',
    ],
  },
  {
    title: 'Merkle Proofs',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
    items: [
      'Individual reading verifiable without exposing sibling data',
      'O(log n) proof size: 10 hashes verify 1 reading among 1,024',
      'Zig-powered: proof generation + verification in <1 microsecond',
      'On-chain root, off-chain leaves: privacy + transparency combined',
    ],
  },
];

export default function AboutPage() {
  const [activeSection, setActiveSection] = useState<string>('mission');

  const scrollTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 bg-gray-950/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 font-bold text-lg">C</span>
            </div>
            <span className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
              CarbonChain
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-1">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeSection === s.id
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-24">

        {/* ═══════════════════════ MISSION ═══════════════════════ */}
        <section id="mission" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Our Mission
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
              Making Carbon Markets{' '}
              <span className="text-emerald-400">Transparent</span>
            </h1>
          </div>
          <div className="max-w-3xl mx-auto space-y-6 text-gray-300 leading-relaxed text-lg">
            <p>
              The voluntary carbon market is projected to reach $100 billion by 2030, yet it
              suffers from a fundamental trust deficit. Credits are double-counted, verification
              is opaque, and retirement claims are unauditable. CarbonChain exists to fix this
              by making every carbon credit a real-time, blockchain-verified, publicly auditable
              digital asset.
            </p>
            <p>
              Our system connects physical IoT sensors directly to the BSV blockchain through a
              high-performance oracle engine. Every CO2 reading, every temperature measurement,
              every humidity data point is hashed, batched into Merkle trees, and permanently
              recorded on-chain. The result is an immutable chain of custody from sensor to
              certificate, with no intermediaries and no room for manipulation.
            </p>
            <p>
              We chose BSV because it is the only blockchain that can actually handle industrial
              workloads: sub-cent transaction fees, unbounded block sizes, and native data
              capabilities through the Chronicle upgrade. While other chains debate scaling
              roadmaps, CarbonChain is already processing 1,000+ transactions per second on
              a single oracle node with room to grow.
            </p>
          </div>

          {/* BSV advantages */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12 max-w-4xl mx-auto">
            {[
              { stat: '<0.001 USD', label: 'Cost per TX', sub: 'Industrial-grade affordability' },
              { stat: '4 GB+', label: 'Block size', sub: 'Unbounded throughput capacity' },
              { stat: 'Chronicle', label: 'Native opcodes', sub: 'On-chain Merkle verification' },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center hover:border-emerald-500/30 transition-colors"
              >
                <div className="text-2xl font-bold text-emerald-400 mb-1">{card.stat}</div>
                <div className="text-white font-medium">{card.label}</div>
                <div className="text-gray-500 text-sm mt-1">{card.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════════ ARCHITECTURE ═══════════════════ */}
        <section id="architecture" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              System Overview
            </h2>
          </div>

          {/* ASCII diagram */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 sm:p-8 mb-12 overflow-x-auto">
            <pre className="text-emerald-400 text-xs sm:text-sm font-mono leading-relaxed whitespace-pre text-center">
{`[IoT Sensors] ──── [Oracle Engine] ──── [BSV Blockchain]
      │                    │                     │
      │                    ▼                     ▼
      │             [Zig Merkle]          [CarbonToken]
      │                    │                     │
      │                    ▼                     ▼
      │            [Verification]         [Marketplace]
      │                    │                     │
      │                    ▼                     ▼
      └──────────── [Certificates]       [Retirement]`}
            </pre>
          </div>

          {/* Component grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ARCH_NODES.map((node) => (
              <div
                key={node.name}
                className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-emerald-500/30 transition-colors"
              >
                <h3 className="text-emerald-400 font-semibold mb-2">{node.name}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════════ CHRONICLE ═══════════════════ */}
        <section id="chronicle" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Chronicle
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Restoring Bitcoin&apos;s Original Protocol
            </h2>
            <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
              Chronicle re-enables opcodes that were disabled in 2010, giving smart contracts
              the full computational power Satoshi originally designed. CarbonChain leverages
              these opcodes for on-chain Merkle verification, compact binary parsing, and
              efficient fee arithmetic.
            </p>
          </div>

          {/* Opcodes grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
            {OPCODES.map((op) => (
              <div
                key={op.code}
                className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-emerald-500/30 transition-colors"
              >
                <code className="text-emerald-400 font-mono font-bold text-sm">{op.code}</code>
                <p className="text-gray-400 text-sm mt-2 leading-relaxed">{op.use}</p>
              </div>
            ))}
          </div>

          {/* Before / After table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-800">
              <h3 className="text-white font-semibold">Before vs. After Chronicle</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-left">
                    <th className="px-6 py-3 font-medium">Metric</th>
                    <th className="px-6 py-3 font-medium">Before</th>
                    <th className="px-6 py-3 font-medium">After</th>
                    <th className="px-6 py-3 font-medium">Improvement</th>
                  </tr>
                </thead>
                <tbody>
                  {CHRONICLE_COMPARISON.map((row) => (
                    <tr key={row.metric} className="border-t border-gray-800/50">
                      <td className="px-6 py-3 text-gray-300">{row.metric}</td>
                      <td className="px-6 py-3 text-red-400/70 font-mono">{row.before}</td>
                      <td className="px-6 py-3 text-emerald-400 font-mono">{row.after}</td>
                      <td className="px-6 py-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                          {row.improvement}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-center text-gray-400 mt-8 italic text-lg">
            &ldquo;Chronicle restores Bitcoin&apos;s original protocol — and CarbonChain is ready.&rdquo;
          </p>
        </section>

        {/* ═══════════════════ ECONOMICS ═══════════════════ */}
        <section id="economics" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Economics
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              How CarbonChain Generates Value
            </h2>
          </div>

          {/* Fee cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            {[
              { label: 'Mint Fee', pct: '1%', desc: 'On every new carbon credit tokenized', color: 'emerald' },
              { label: 'Transfer Fee', pct: '0.5%', desc: 'On every peer-to-peer transfer', color: 'blue' },
              { label: 'Buy Fee', pct: '1%', desc: 'On every marketplace purchase', color: 'purple' },
              { label: 'Retire Fee', pct: '10 sats', desc: 'Flat fee on credit retirement', color: 'amber' },
            ].map((fee) => (
              <div
                key={fee.label}
                className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center hover:border-emerald-500/30 transition-colors"
              >
                <div className={`text-3xl font-bold mb-1 ${
                  fee.color === 'emerald' ? 'text-emerald-400' :
                  fee.color === 'blue' ? 'text-blue-400' :
                  fee.color === 'purple' ? 'text-purple-400' :
                  'text-amber-400'
                }`}>
                  {fee.pct}
                </div>
                <div className="text-white font-medium text-sm">{fee.label}</div>
                <div className="text-gray-500 text-xs mt-1">{fee.desc}</div>
              </div>
            ))}
          </div>

          {/* Market context */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-3">Market Pricing</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Standard carbon credits trade at $25-50 per ton
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Blockchain-verified credits command a 30-55% premium
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Premium driven by provable chain of custody and real-time data
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Treasury accumulates fees automatically from every on-chain operation
                </li>
              </ul>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-3">Revenue Model</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  FeeEngine embedded in every smart contract method
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Fees paid atomically in the same TX (no separate billing)
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  SmartBudget: automated spend control per session
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">&#9679;</span>
                  Kill-switch: auto-halt if wallet balance drops below reserve
                </li>
              </ul>
            </div>
          </div>

          {/* ROI Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-800">
              <h3 className="text-white font-semibold">Treasury ROI by Throughput Level</h3>
              <p className="text-gray-500 text-sm mt-1">
                Projected fee revenue at different TPS sustained rates (FeeEngine only, excludes credit premium)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-left">
                    <th className="px-6 py-3 font-medium">TPS</th>
                    <th className="px-6 py-3 font-medium">TX / Day</th>
                    <th className="px-6 py-3 font-medium">Fees / Day</th>
                    <th className="px-6 py-3 font-medium">Fees / Month</th>
                    <th className="px-6 py-3 font-medium">Fees / Year</th>
                  </tr>
                </thead>
                <tbody>
                  {ROI_TABLE.map((row) => (
                    <tr key={row.tps} className="border-t border-gray-800/50">
                      <td className="px-6 py-3 text-emerald-400 font-mono font-bold">{row.tps}</td>
                      <td className="px-6 py-3 text-gray-300 font-mono">{row.txDay}</td>
                      <td className="px-6 py-3 text-gray-300 font-mono">{row.feesDay}</td>
                      <td className="px-6 py-3 text-gray-300 font-mono">{row.feesMonth}</td>
                      <td className="px-6 py-3 text-white font-mono font-semibold">{row.feesYear}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ═══════════════════ SECURITY ═══════════════════ */}
        <section id="security" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Security
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Defense in Depth
            </h2>
            <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
              Four layers of protection ensure data integrity from sensor to blockchain,
              with automatic shutdown mechanisms and tamper-evident audit trails.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SECURITY_FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-emerald-500/30 transition-colors"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <h3 className="text-white font-semibold text-lg">{feat.title}</h3>
                </div>
                <ul className="space-y-2">
                  {feat.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-gray-400 text-sm">
                      <span className="text-emerald-400/60 mt-0.5 shrink-0">&#9656;</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════════ OPEN DATA ═══════════════════ */}
        <section id="opendata" className="scroll-mt-24">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
              Open Data
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Publicly Verifiable by Design
            </h2>
            <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
              CarbonChain operates on a principle of radical transparency. Every data point
              is independently verifiable, every transaction is publicly indexed, and every
              certificate can be validated without trusting us.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {[
              {
                title: 'MAP Protocol Indexed',
                desc: 'Every transaction tagged with MAP protocol (app=CARBONCHAIN) and indexed on bsv.lol for instant lookup by any third party.',
                tag: 'bsv.lol',
              },
              {
                title: 'Public Sensor Data',
                desc: 'All CO2, temperature, and humidity readings are recorded on-chain. Anyone can reconstruct the complete environmental dataset.',
                tag: 'On-chain',
              },
              {
                title: 'API Documentation',
                desc: 'REST endpoints for transaction verification, certificate lookup, stream stats, and batch history. No API key required for read operations.',
                tag: 'REST API',
              },
              {
                title: 'Independent Verification',
                desc: 'Certificates include Merkle proof, TXID, and Chronicle opcodes. Verify any credit without CarbonChain infrastructure — just the blockchain.',
                tag: 'Trustless',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-emerald-500/30 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-semibold">{card.title}</h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-xs font-mono">
                    {card.tag}
                  </span>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>

          {/* MAP prefix callout */}
          <div className="mt-12 bg-gray-900 border border-emerald-500/20 rounded-xl p-6 max-w-3xl mx-auto text-center">
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">
              MAP Protocol Prefix (hex)
            </p>
            <code className="text-emerald-400 font-mono text-sm sm:text-base break-all">
              006a4d4150534554617070636172626f6e636861696e
            </code>
            <p className="text-gray-500 text-sm mt-3">
              Use this prefix to filter all CarbonChain transactions on any BSV block explorer.
            </p>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-800 mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-emerald-500/20 flex items-center justify-center">
                <span className="text-emerald-400 font-bold text-sm">C</span>
              </div>
              <span className="text-gray-400 text-sm">CarbonChain &copy; 2026</span>
            </div>
            <div className="flex items-center gap-6 text-gray-500 text-sm">
              <a href="/impact" className="hover:text-emerald-400 transition-colors">Impact</a>
              <a href="/marketplace" className="hover:text-emerald-400 transition-colors">Marketplace</a>
              <a href="/web/about" className="hover:text-emerald-400 transition-colors">About</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
