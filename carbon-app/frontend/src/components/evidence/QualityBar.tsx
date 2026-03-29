'use client';

/**
 * QualityBar — Data quality visualization.
 * Shows valid/rejected distribution and overall score.
 */

interface QualityBarProps {
  valid: number;
  total: number;
  avgScore: number;
}

export default function QualityBar({ valid, total, avgScore }: QualityBarProps) {
  const rejected = total - valid;
  const pctValid = total > 0 ? Math.round((valid / total) * 100) : 0;
  const scoreColor = avgScore >= 75 ? 'text-emerald-400' : avgScore >= 50 ? 'text-yellow-400' : 'text-red-400';
  const barColor = avgScore >= 75 ? 'bg-emerald-500' : avgScore >= 50 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-4">
      {/* Score + stats row */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <span className={`text-4xl font-bold ${scoreColor}`}>{avgScore}</span>
          <span className="text-gray-500 text-sm">/100 average quality score</span>
        </div>
        <div className="flex gap-6 text-sm">
          <div className="text-center">
            <p className="text-emerald-400 font-bold">{valid.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Valid</p>
          </div>
          <div className="text-center">
            <p className="text-red-400 font-bold">{rejected.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Rejected</p>
          </div>
          <div className="text-center">
            <p className="text-white font-bold">{total.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total</p>
          </div>
        </div>
      </div>

      {/* Bar */}
      <div className="w-full bg-gray-800 rounded-full h-4 overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-1000 ease-out`}
          style={{ width: `${pctValid}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 text-center">{pctValid}% of readings passed quality validation</p>
    </div>
  );
}
