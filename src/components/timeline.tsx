"use client";

import { motion } from "framer-motion";
import type { BreachResult } from "@/lib/types";

const SEVERITY_COLORS = {
  critical: "#ff0040",
  high: "#ff6600",
  medium: "#ffaa00",
  low: "#00ff41",
};

export default function Timeline({ breaches }: { breaches: BreachResult[] }) {
  const sorted = [...breaches].sort(
    (a, b) => new Date(b.breachDate).getTime() - new Date(a.breachDate).getTime()
  );

  return (
    <div className="relative mt-4">
      {/* Vertical line */}
      <div className="absolute left-4 top-0 bottom-0 w-px bg-green-500/20" />

      <div className="space-y-6">
        {sorted.map((breach, index) => {
          const color = SEVERITY_COLORS[breach.severity];
          return (
            <motion.div
              key={`${breach.source}-${index}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative pl-10"
            >
              {/* Dot */}
              <div
                className="absolute left-2.5 top-2 w-3 h-3 rounded-full border-2"
                style={{
                  borderColor: color,
                  backgroundColor: `${color}40`,
                  boxShadow: `0 0 8px ${color}60`,
                }}
              />

              <div
                className="rounded-lg border p-4 bg-black/30"
                style={{ borderColor: `${color}30` }}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-mono font-bold text-gray-200 text-sm">
                    {breach.source}
                  </h4>
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-mono font-bold uppercase"
                      style={{ backgroundColor: `${color}20`, color }}
                    >
                      {breach.severity}
                    </span>
                    <span className="text-xs font-mono text-gray-500">
                      {breach.breachDate}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-400 font-mono mb-2 line-clamp-2">
                  {breach.description.replace(/<[^>]*>/g, "")}
                </p>

                <div className="flex flex-wrap gap-1">
                  {breach.dataExposed.map((data) => (
                    <span
                      key={data}
                      className="px-2 py-0.5 rounded text-xs font-mono bg-white/5 text-gray-400"
                    >
                      {data}
                    </span>
                  ))}
                </div>

                {breach.recordCount && (
                  <p className="text-xs font-mono text-gray-500 mt-2">
                    {breach.recordCount.toLocaleString()} records affected
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
