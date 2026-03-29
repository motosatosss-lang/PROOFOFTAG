'use client';

/**
 * PackSummary — Executive summary section of the Evidence Pack.
 * Shows facility info, date range, and 4 key metrics.
 */

interface PackSummaryProps {
  summary: {
    title: string;
    facility: {
      name: string;
      company: string;
      sector: string;
      location: {
        city: string;
        region: string;
        country: string;
        coordinates: { lat: number; lng: number };
      };
    };
    period: { start: string; end: string; durationDays: number };
    keyMetrics: {
      totalReadings: number;
      validReadings: number;
      rejectedReadings: number;
      avgQualityScore: number;
      sensorsActive: number;
      avgCO2ppm: number;
      totalTonnageCO2e: number;
      dataCompleteness: number;
    };
    verdict: string;
  };
  generatedAt: string;
  packId: string;
}

export default function PackSummary({ summary, generatedAt, packId }: PackSummaryProps) {
  const f = summary.facility;
  const m = summary.keyMetrics;

  const verdictColor: Record<string, string> = {
    VERIFICATION_READY: 'bg-emerald-600/20 text-emerald-400 border-emerald-600/30',
    NEEDS_REVIEW: 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30',
    NON_COMPLIANT: 'bg-red-600/20 text-red-400 border-red-600/30',
  };

  const verdictLabel: Record<string, string> = {
    VERIFICATION_READY: 'VERIFICATION READY',
    NEEDS_REVIEW: 'NEEDS REVIEW',
    NON_COMPLIANT: 'NON COMPLIANT',
  };

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-5">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-white">Verified Environmental Monitoring Report</h1>
          <p className="text-sm text-gray-500 mt-1">Independently verifiable environmental evidence for audit, reporting, and partner review.</p>
          <p className="text-gray-400 mt-2">{f.name} — {f.company}</p>
          <p className="text-sm text-gray-500">
            {f.location.city}, {f.location.region}, {f.location.country} ({f.sector})
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {new Date(summary.period.start).toLocaleDateString()} — {new Date(summary.period.end).toLocaleDateString()}
            {' '}({summary.period.durationDays} days)
          </p>
        </div>
        <div className="text-right space-y-2">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${verdictColor[summary.verdict] || verdictColor.NEEDS_REVIEW}`}>
            {verdictLabel[summary.verdict] || summary.verdict}
          </span>
          <p className="text-xs text-gray-500">Report Reference</p>
          <p className="text-xs text-gray-500 font-mono">{packId}</p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Metric
          label="Total Readings"
          value={m.totalReadings.toLocaleString()}
          sub={`${m.validReadings} valid / ${m.rejectedReadings} rejected`}
        />
        <Metric
          label="Quality Score"
          value={`${m.avgQualityScore}/100`}
          sub={`${m.dataCompleteness}% completeness`}
          highlight={m.avgQualityScore >= 75}
        />
        <Metric
          label="Avg CO₂"
          value={`${m.avgCO2ppm} ppm`}
          sub={`${m.sensorsActive} sensors active`}
        />
        <Metric
          label="Measured Emissions"
          value={`${m.totalTonnageCO2e} tCO₂e`}
          sub="Estimated from verified sensor data"
          highlight
        />
      </div>
    </div>
  );
}

function Metric({ label, value, sub, highlight }: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 border ${highlight ? 'bg-emerald-600/10 border-emerald-600/20' : 'bg-gray-800/50 border-gray-700/50'}`}>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`text-xl font-bold mt-1 ${highlight ? 'text-emerald-400' : 'text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}
