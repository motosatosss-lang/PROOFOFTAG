"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Download } from "lucide-react";
import ScanAnimation from "@/components/scan-animation";
import ResultsDashboard from "@/components/results-dashboard";
import type { SearchResults, ScanDepth } from "@/lib/types";

export default function ResultsPage({
  params,
}: {
  params: Promise<{ query: string }>;
}) {
  const { query } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const decodedQuery = decodeURIComponent(query);
  const depth = (searchParams.get("depth") || "standard") as ScanDepth;

  const [phase, setPhase] = useState<"scanning" | "results" | "error">("scanning");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchResults = useCallback(async () => {
    try {
      const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
      const url = `/api/search?q=${encodeURIComponent(decodedQuery)}&depth=${depth}${isDemoMode ? "&demo=true" : ""}`;
      const res = await fetch(url);

      if (res.status === 429) {
        setError("Rate limit exceeded. Please try again later.");
        setPhase("error");
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Search failed");
        setPhase("error");
        return;
      }

      const data: SearchResults = await res.json();
      setResults(data);
    } catch {
      setError("Network error. Please check your connection.");
      setPhase("error");
    }
  }, [decodedQuery, depth]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleScanComplete = useCallback(() => {
    if (results) {
      setPhase("results");
    }
  }, [results]);

  useEffect(() => {
    if (results && phase === "scanning") {
      // Wait a bit for the animation to catch up
      const timer = setTimeout(() => setPhase("results"), 4000);
      return () => clearTimeout(timer);
    }
  }, [results, phase]);

  const handleExport = () => {
    if (!results) return;
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `footprint-${decodedQuery}-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Save to history
  useEffect(() => {
    if (results) {
      try {
        const history = JSON.parse(localStorage.getItem("scan-history") || "[]");
        const entry = {
          query: results.query,
          timestamp: results.timestamp,
          exposureScore: results.exposureScore,
          riskLevel: results.riskLevel,
        };
        const filtered = history.filter(
          (h: { query: string }) => h.query !== results.query
        );
        filtered.unshift(entry);
        localStorage.setItem("scan-history", JSON.stringify(filtered.slice(0, 50)));
      } catch {
        // localStorage not available
      }
    }
  }, [results]);

  return (
    <main className="min-h-screen px-4 py-8">
      {/* Header */}
      <div className="max-w-4xl mx-auto flex items-center justify-between mb-8">
        <button
          onClick={() => router.push("/")}
          className="flex items-center gap-2 text-green-600 hover:text-green-400 font-mono text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          New Scan
        </button>

        <h1 className="font-['Orbitron'] text-lg text-green-400 text-glow-green hidden sm:block">
          DFS
        </h1>

        {results && (
          <button
            onClick={handleExport}
            className="flex items-center gap-2 text-cyan-600 hover:text-cyan-400 font-mono text-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        )}
      </div>

      {/* Target info */}
      <div className="max-w-4xl mx-auto mb-8 text-center">
        <p className="text-xs font-mono text-gray-600 mb-1">TARGET</p>
        <p className="text-xl font-mono text-cyan-400 text-glow-cyan">{decodedQuery}</p>
        <p className="text-xs font-mono text-gray-600 mt-1">
          Scan depth: {depth.toUpperCase()}
        </p>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {phase === "scanning" && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ScanAnimation onComplete={handleScanComplete} />
          </motion.div>
        )}

        {phase === "results" && results && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <ResultsDashboard results={results} />
          </motion.div>
        )}

        {phase === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-md mx-auto text-center"
          >
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-8">
              <div className="text-4xl mb-4">⚠</div>
              <h2 className="font-mono text-red-400 text-lg mb-2">Scan Failed</h2>
              <p className="text-sm font-mono text-gray-400">{error}</p>
              <button
                onClick={() => {
                  setPhase("scanning");
                  setError(null);
                  fetchResults();
                }}
                className="mt-6 px-6 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded text-red-400 font-mono text-sm transition-colors"
              >
                Retry
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
