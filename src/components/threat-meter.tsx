"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { RiskLevel } from "@/lib/types";

interface ThreatMeterProps {
  score: number;
  riskLevel: RiskLevel;
}

const RISK_COLORS: Record<RiskLevel, string> = {
  low: "#00ff41",
  medium: "#ffaa00",
  high: "#ff6600",
  critical: "#ff0040",
};

const RISK_LABELS: Record<RiskLevel, string> = {
  low: "LOW EXPOSURE",
  medium: "MODERATE EXPOSURE",
  high: "HIGH EXPOSURE",
  critical: "CRITICAL EXPOSURE",
};

export default function ThreatMeter({ score, riskLevel }: ThreatMeterProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const color = RISK_COLORS[riskLevel];

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= score) {
        setDisplayScore(score);
        clearInterval(interval);
      } else {
        setDisplayScore(Math.round(current));
      }
    }, duration / steps);
    return () => clearInterval(interval);
  }, [score]);

  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference - (displayScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        <svg className="w-48 h-48 -rotate-90" viewBox="0 0 160 160">
          {/* Background circle */}
          <circle cx="80" cy="80" r="70" fill="none" stroke="#1a1a2e" strokeWidth="8" />
          {/* Progress circle */}
          <motion.circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-4xl font-bold font-mono"
            style={{ color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {displayScore}
          </motion.span>
          <span className="text-xs font-mono text-gray-500 mt-1">/100</span>
        </div>
      </div>

      <motion.div
        className="mt-3 px-4 py-1.5 rounded font-mono text-sm font-bold tracking-wider"
        style={{
          color,
          borderColor: color,
          borderWidth: 1,
          boxShadow: `0 0 10px ${color}40`,
        }}
        animate={riskLevel === "critical" ? { opacity: [1, 0.5, 1] } : {}}
        transition={{ duration: 1, repeat: Infinity }}
      >
        {RISK_LABELS[riskLevel]}
      </motion.div>
    </div>
  );
}
