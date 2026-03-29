'use client';

/**
 * ComplianceFooter — Standards, methodology, and legal disclaimer.
 * Looks like the footer of an audit document.
 */

interface ComplianceFooterProps {
  compliance: {
    methodology: string;
    standards: string[];
    vintage: number;
    regulatoryFramework: string;
    verificationLevel: string;
    disclaimer: string;
  };
  signature: {
    algorithm: string;
    hash: string;
  };
}

export default function ComplianceFooter({ compliance, signature }: ComplianceFooterProps) {
  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-4">
      <h2 className="text-lg font-semibold text-gray-200">Methodology & References</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Methodology Alignment</p>
          <p className="text-sm text-gray-300">{compliance.methodology}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Relevant Framework</p>
          <p className="text-sm text-gray-300">{compliance.regulatoryFramework}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Verification Basis</p>
          <p className="text-sm text-gray-300">{compliance.verificationLevel}</p>
        </div>
      </div>

      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Standards Referenced</p>
        <div className="flex flex-wrap gap-2">
          {compliance.standards.map(std => (
            <span key={std} className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-300 border border-gray-700">
              {std}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-3 border border-gray-700/50">
        <div className="w-8 h-8 bg-emerald-600/20 rounded-full flex items-center justify-center text-emerald-400 font-bold text-sm">
          ✓
        </div>
        <div>
          <p className="text-xs text-gray-400">
            Digitally signed evidence
          </p>
          <p className="text-xs font-mono text-gray-500">{signature.hash.slice(0, 48)}...</p>
        </div>
      </div>

      <p className="text-xs text-gray-600 leading-relaxed border-t border-gray-800 pt-4">
        {compliance.disclaimer}
      </p>
    </div>
  );
}
