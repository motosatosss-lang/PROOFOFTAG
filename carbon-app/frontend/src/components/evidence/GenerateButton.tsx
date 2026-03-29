'use client';

/**
 * GenerateButton — Triggers Evidence Pack generation.
 * Shows progress during generation.
 */

interface GenerateButtonProps {
  onGenerate: () => void;
  generating: boolean;
  progress: { step: string; progress: number; message: string } | null;
  compact?: boolean;
}

export default function GenerateButton({ onGenerate, generating, progress, compact }: GenerateButtonProps) {
  if (compact) {
    return (
      <button
        onClick={onGenerate}
        disabled={generating}
        className={`text-xs px-3 py-1.5 rounded-lg transition font-medium ${
          generating
            ? 'bg-gray-700 text-gray-400 cursor-wait'
            : 'bg-emerald-600 text-white hover:bg-emerald-500'
        }`}
      >
        {generating ? `${progress?.progress ?? 0}%` : 'New Report'}
      </button>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={onGenerate}
        disabled={generating}
        className={`px-8 py-3 rounded-xl font-semibold text-lg transition ${
          generating
            ? 'bg-gray-700 text-gray-400 cursor-wait'
            : 'bg-emerald-600 text-white hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-600/25'
        }`}
      >
        {generating ? 'Generating...' : 'Generate Evidence Report'}
      </button>

      {generating && progress && (
        <div className="space-y-2 max-w-sm mx-auto">
          <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${progress.progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 text-center">{progress.message}</p>
        </div>
      )}
    </div>
  );
}
