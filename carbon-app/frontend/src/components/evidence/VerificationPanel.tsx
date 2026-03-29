'use client';

import { useState } from 'react';

/**
 * VerificationPanel — Shows Merkle root, proofs, and how-to-verify steps.
 */

interface Proof {
  leafHash: string;
  sensorId: string;
  readingIndex: number;
  proof: Array<{ hash: string; direction: 'left' | 'right' }>;
  verified: boolean;
}

interface VerificationProps {
  verification: {
    merkleRoot: string;
    totalLeaves: number;
    treeDepth: number;
    proofs: Proof[];
    howToVerify: {
      step1: string;
      step2: string;
      step3: string;
      explorerUrl: string;
    };
    engine: string;
    engineLatencyNs: number;
  };
}

export default function VerificationPanel({ verification }: VerificationProps) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const v = verification;

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-6">
      {/* Merkle Root */}
      <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Evidence Fingerprint</p>
          <span className="text-xs text-gray-500">
            {v.totalLeaves} measurements sealed | {v.treeDepth} verification layers
          </span>
        </div>
        <p className="text-sm font-mono text-emerald-400 break-all">{v.merkleRoot}</p>
      </div>

      {/* Proofs */}
      <div>
        <p className="text-sm font-semibold text-gray-300 mb-3">Sample Integrity Checks</p>
        <div className="space-y-2">
          {v.proofs.map((proof, i) => (
            <div key={i} className="bg-gray-800/30 rounded-lg border border-gray-700/30">
              <button
                className="w-full flex items-center justify-between px-4 py-3 text-sm"
                onClick={() => setExpanded(expanded === i ? null : i)}
              >
                <span className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${proof.verified ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="text-gray-300 font-mono text-xs">{proof.leafHash.slice(0, 24)}...</span>
                  <span className="text-gray-500 text-xs">({proof.sensorId})</span>
                </span>
                <span className={`text-xs font-semibold ${proof.verified ? 'text-emerald-400' : 'text-red-400'}`}>
                  {proof.verified ? 'VERIFIED' : 'FAILED'}
                </span>
              </button>
              {expanded === i && (
                <div className="px-4 pb-3 space-y-1">
                  <p className="text-xs text-gray-500">Proof path ({proof.proof.length} steps):</p>
                  {proof.proof.map((step, j) => (
                    <div key={j} className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-gray-600 w-4">{j + 1}.</span>
                      <span className={`px-1.5 py-0.5 rounded text-xs ${step.direction === 'left' ? 'bg-blue-900/30 text-blue-400' : 'bg-purple-900/30 text-purple-400'}`}>
                        {step.direction}
                      </span>
                      <span className="text-gray-400">{step.hash.slice(0, 32)}...</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* How to Verify */}
      <div>
        <p className="text-sm font-semibold text-gray-300 mb-3">How to Verify This Data</p>
        <div className="space-y-3">
          <Step num={1} text={v.howToVerify.step1} />
          <Step num={2} text={v.howToVerify.step2} />
          <Step num={3} text={v.howToVerify.step3} />
        </div>
      </div>
    </div>
  );
}

function Step({ num, text }: { num: number; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-6 h-6 bg-emerald-600/20 rounded-full flex items-center justify-center text-emerald-400 text-xs font-bold flex-shrink-0 mt-0.5">
        {num}
      </div>
      <p className="text-sm text-gray-400">{text}</p>
    </div>
  );
}
