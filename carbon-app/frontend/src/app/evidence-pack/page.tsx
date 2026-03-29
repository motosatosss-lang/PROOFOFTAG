'use client';

import { useState, useEffect } from 'react';
import PackSummary from '../../components/evidence/PackSummary';
import SensorGrid from '../../components/evidence/SensorGrid';
import QualityBar from '../../components/evidence/QualityBar';
import VerificationPanel from '../../components/evidence/VerificationPanel';
import ComplianceFooter from '../../components/evidence/ComplianceFooter';
import GenerateButton from '../../components/evidence/GenerateButton';

/**
 * /evidence-pack — Página pública que muestra un Evidence Pack
 * como un documento profesional para jefes de planta, auditores y CFOs.
 *
 * NO es un dashboard técnico. Es un documento verificable.
 */

const API_URL = process.env.NEXT_PUBLIC_EP_API_URL || 'http://localhost:3004';

interface EvidencePack {
  id: string;
  version: string;
  protocol: string;
  generatedAt: string;
  generationDurationMs: number;
  summary: any;
  sensors: any[];
  readings: any;
  verification: any;
  compliance: any;
  auditTrail: any;
  signature: any;
}

export default function EvidencePackPage() {
  const [pack, setPack] = useState<EvidencePack | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState<{ step: string; progress: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'technical' | 'client'>('technical');

  // Try to load latest pack on mount
  useEffect(() => {
    loadLatestPack();
  }, []);

  async function loadLatestPack() {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/v1/evidence-packs`);
      if (!res.ok) throw new Error('API not available');
      const data = await res.json();
      if (data.packs && data.packs.length > 0) {
        const latest = data.packs[data.packs.length - 1];
        const packRes = await fetch(`${API_URL}/api/v1/evidence-pack/${latest.id}`);
        if (packRes.ok) {
          setPack(await packRes.json());
        }
      }
    } catch {
      // API not running — ok, show generate button
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    try {
      setGenerating(true);
      setError(null);
      setProgress({ step: 'init', progress: 0, message: 'Starting generation...' });

      const res = await fetch(`${API_URL}/api/v1/evidence-pack/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readingsPerSensor: 100, periodDays: 7, demoMode: true }),
      });

      if (!res.ok) throw new Error('Generation failed');
      const newPack = await res.json();
      setPack(newPack);
      setProgress({ step: 'complete', progress: 100, message: 'Evidence Pack ready' });
    } catch (err: any) {
      setError(err.message || 'Failed to generate Evidence Pack');
    } finally {
      setGenerating(false);
    }
  }

  // ─── No pack yet — show landing ─────────────────────────
  if (!pack && !loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center max-w-lg mx-auto px-6">
          <div className="text-6xl mb-6">🏭</div>
          <h1 className="text-3xl font-bold text-white mb-3">Evidence Report</h1>
          <p className="text-gray-400 mb-4">
            Independently verifiable environmental evidence for audit, reporting, and partner review.
          </p>
          <p className="text-gray-500 text-sm mb-8">
            Connect your sensors. We validate, seal, and deliver a report that no spreadsheet can match.
          </p>
          <GenerateButton
            onGenerate={handleGenerate}
            generating={generating}
            progress={progress}
          />
          {error && (
            <p className="text-red-400 text-sm mt-4">
              {error}. Make sure the Evidence Pack API is running on port 3004.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">Loading Evidence Pack...</div>
      </div>
    );
  }

  // ─── Pack loaded — render document ──────────────────────
  const s = pack!.summary;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header bar */}
      <header className="sticky top-0 z-50 bg-gray-900/95 backdrop-blur border-b border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-emerald-400 font-bold text-lg">CarbonChain</span>
            <span className="text-gray-600">|</span>
            <span className="text-sm text-gray-400 font-mono">{pack!.id}</span>
          </div>
          <div className="flex items-center gap-3">
            {/* View toggle */}
            <div className="flex bg-gray-800 rounded-lg p-0.5 text-xs">
              <button
                className={`px-3 py-1.5 rounded-md transition ${viewMode === 'technical' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}
                onClick={() => setViewMode('technical')}
              >
                Technical
              </button>
              <button
                className={`px-3 py-1.5 rounded-md transition ${viewMode === 'client' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}
                onClick={() => setViewMode('client')}
              >
                Client View
              </button>
            </div>
            <button
              onClick={() => window.print()}
              className="text-xs bg-gray-800 text-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-700 transition"
            >
              Download PDF
            </button>
            <GenerateButton
              onGenerate={handleGenerate}
              generating={generating}
              progress={progress}
              compact
            />
          </div>
        </div>
      </header>

      {/* Document body */}
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8 print:space-y-6">

        {/* Client view mode */}
        {viewMode === 'client' ? (
          <ClientView pack={pack!} />
        ) : (
          <>
            {/* Executive Summary */}
            <PackSummary summary={s} generatedAt={pack!.generatedAt} packId={pack!.id} />

            {/* Sensor Inventory */}
            <section>
              <h2 className="text-lg font-semibold text-gray-200 mb-4">Sensor Inventory</h2>
              <SensorGrid sensors={pack!.sensors} />
            </section>

            {/* Data Quality */}
            <section>
              <h2 className="text-lg font-semibold text-gray-200 mb-4">Data Quality</h2>
              <QualityBar
                valid={s.keyMetrics.validReadings}
                total={s.keyMetrics.totalReadings}
                avgScore={s.keyMetrics.avgQualityScore}
              />
            </section>

            {/* Verification — collapsible, not the protagonist */}
            <VerificationSection verification={pack!.verification} />

            {/* Compliance */}
            <ComplianceFooter compliance={pack!.compliance} signature={pack!.signature} />
          </>
        )}
      </main>
    </div>
  );
}

// ─── Client View (jargon-free) ───────────────────────────

function ClientView({ pack }: { pack: EvidencePack }) {
  const s = pack.summary;
  const f = s.facility;

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8 print:border-0 print:p-0 space-y-8">
      {/* Letterhead */}
      <div className="flex justify-between items-start border-b border-gray-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Verified Environmental Monitoring Report</h1>
          <p className="text-gray-400 mt-1">{f.name} — {f.company}</p>
          <p className="text-gray-500 text-sm">{f.location.city}, {f.location.region}, {f.location.country}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500 font-mono">{pack.id}</p>
          <p className="text-xs text-gray-500">{new Date(pack.generatedAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* What We Measured */}
      <div>
        <h2 className="text-lg font-semibold text-emerald-400 mb-3">What We Measured</h2>
        <p className="text-gray-300 leading-relaxed">
          During the period {new Date(s.period.start).toLocaleDateString()} to {new Date(s.period.end).toLocaleDateString()},{' '}
          {pack.sensors.length} environmental monitoring instruments at {f.name} continuously measured
          air quality, temperature, humidity, and process emissions. A total of{' '}
          <strong className="text-white">{s.keyMetrics.totalReadings.toLocaleString()} measurements</strong> were
          collected and independently validated.
        </p>
      </div>

      {/* Key Findings */}
      <div>
        <h2 className="text-lg font-semibold text-emerald-400 mb-3">Key Findings</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Verified Measurements" value={s.keyMetrics.validReadings.toLocaleString()} />
          <MetricCard label="Data Quality Score" value={`${s.keyMetrics.avgQualityScore}/100`} />
          <MetricCard label="Estimated Emissions" value={`${s.keyMetrics.totalTonnageCO2e} tCO₂e`} />
          <MetricCard label="Data Completeness" value={`${s.keyMetrics.dataCompleteness}%`} />
        </div>
      </div>

      {/* Why You Can Trust This Data */}
      <div>
        <h2 className="text-lg font-semibold text-emerald-400 mb-3">Why You Can Trust This Data</h2>
        <div className="space-y-3">
          <TrustStep number={1} text="Each measurement was recorded by calibrated instruments meeting ISO 14001:2015 standards." />
          <TrustStep number={2} text="Every data point is sealed and stored in a permanent, tamper-proof record that cannot be altered after the fact." />
          <TrustStep number={3} text="Any measurement can be independently verified by anyone, without contacting CarbonChain." />
        </div>
      </div>

      {/* What Risk This Eliminates */}
      <div>
        <h2 className="text-lg font-semibold text-emerald-400 mb-3">What This Changes For You</h2>
        <ul className="space-y-3 text-gray-300">
          <li className="flex items-start gap-3">
            <span className="text-emerald-400 mt-0.5">—</span>
            <span><strong className="text-white">No more internal disputes about data integrity.</strong> Every measurement has a permanent, verifiable record. If someone questions a reading, the proof already exists.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-emerald-400 mt-0.5">—</span>
            <span><strong className="text-white">Faster audits, less paperwork.</strong> Instead of pulling spreadsheets, cross-referencing PDFs, and explaining manual processes — hand this to the auditor. The chain of custody is built in.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-emerald-400 mt-0.5">—</span>
            <span><strong className="text-white">Defensible evidence for regulators and partners.</strong> EU ETS, ISO audits, supply chain due diligence — this document stands on its own without a phone call to explain it.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-emerald-400 mt-0.5">—</span>
            <span><strong className="text-white">Eliminates dependency on Excel and good faith.</strong> Your environmental data stops living in files that anyone can edit. It moves to a system where changes are impossible and verification is instant.</span>
          </li>
        </ul>
      </div>

      {/* Certification */}
      <div className="flex items-center gap-4 bg-gray-800/50 rounded-xl p-5 border border-gray-700">
        <div className="w-12 h-12 bg-emerald-600/20 rounded-full flex items-center justify-center text-emerald-400 text-xl font-bold">
          ✓
        </div>
        <div>
          <p className="text-white font-semibold">Verified & Signed</p>
          <p className="text-gray-400 text-sm">
            Pack {pack.id} | {pack.compliance.methodology} | {pack.compliance.standards.join(', ')}
          </p>
        </div>
      </div>

      {/* Self-Test: Stakeholder Validation */}
      <div className="border-t border-gray-800 pt-6">
        <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Stakeholder Validation Checklist</p>
        <div className="space-y-2 text-sm text-gray-400">
          <p><strong className="text-gray-300">Plant Manager:</strong> "After seeing this, what do you think CarbonChain is delivering to you?"</p>
          <p><strong className="text-gray-300">Auditor:</strong> "What part of this pack could you verify yourself without calling the provider?"</p>
          <p><strong className="text-gray-300">CFO:</strong> "What discussion or risk does this document eliminate for you?"</p>
        </div>
        <p className="text-xs text-gray-600 mt-3 italic">If the answers are clear, the pack works. If there is confusion, the pack needs more clarity — not more code.</p>
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-600 leading-relaxed">
        {pack.compliance.disclaimer}
      </p>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-xl font-bold text-white mt-1">{value}</p>
    </div>
  );
}

function VerificationSection({ verification }: { verification: any }) {
  const [open, setOpen] = useState(false);

  return (
    <section>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-left group"
      >
        <h2 className="text-lg font-semibold text-gray-200">
          Data Integrity
          <span className="text-xs text-gray-500 ml-2 font-normal">
            Evidence Seal: {verification.merkleRoot.slice(0, 16)}...
          </span>
        </h2>
        <span className="text-gray-500 text-sm group-hover:text-gray-300 transition">
          {open ? 'Hide details' : 'Show technical details'}
        </span>
      </button>
      <div className="mt-2 flex items-center gap-4 text-sm text-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {verification.totalLeaves} measurements sealed
        </span>
        <span>{verification.proofs.filter((p: any) => p.verified).length}/{verification.proofs.length} integrity checks passed</span>
      </div>
      {open && (
        <div className="mt-4">
          <VerificationPanel verification={verification} />
        </div>
      )}
    </section>
  );
}

function TrustStep({ number, text }: { number: number; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 bg-emerald-600/20 rounded-full flex items-center justify-center text-emerald-400 text-sm font-bold flex-shrink-0 mt-0.5">
        {number}
      </div>
      <p className="text-gray-300">{text}</p>
    </div>
  );
}
