"use client";

import { motion } from "framer-motion";
import type { SearchResults } from "@/lib/types";

interface Node {
  id: string;
  label: string;
  type: "center" | "social" | "breach" | "web" | "metadata";
  color: string;
  x: number;
  y: number;
}

const TYPE_COLORS = {
  center: "#00d4ff",
  social: "#00ff41",
  breach: "#ff0040",
  web: "#ffaa00",
  metadata: "#a855f7",
};

export default function DigitalFootprintMap({ results }: { results: SearchResults }) {
  const centerX = 300;
  const centerY = 200;
  const nodes: Node[] = [];

  // Center node
  nodes.push({
    id: "center",
    label: results.query,
    type: "center",
    color: TYPE_COLORS.center,
    x: centerX,
    y: centerY,
  });

  // Social nodes
  const socialFound = results.social.filter((s) => s.exists);
  socialFound.forEach((s, i) => {
    const angle = (i / socialFound.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 130;
    nodes.push({
      id: `social-${i}`,
      label: s.platform,
      type: "social",
      color: TYPE_COLORS.social,
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    });
  });

  // Breach nodes
  results.breaches.forEach((b, i) => {
    const angle = (i / Math.max(results.breaches.length, 1)) * Math.PI - Math.PI / 4;
    const radius = 160;
    nodes.push({
      id: `breach-${i}`,
      label: b.source.split("(")[0].trim(),
      type: "breach",
      color: TYPE_COLORS.breach,
      x: centerX + Math.cos(angle) * radius + 40,
      y: centerY + Math.sin(angle) * radius + 60,
    });
  });

  // Metadata nodes
  results.metadata.forEach((m, i) => {
    const angle = (i / Math.max(results.metadata.length, 1)) * Math.PI + Math.PI;
    const radius = 140;
    nodes.push({
      id: `meta-${i}`,
      label: m.title.replace("Found", "").trim(),
      type: "metadata",
      color: TYPE_COLORS.metadata,
      x: centerX + Math.cos(angle) * radius - 20,
      y: centerY + Math.sin(angle) * radius,
    });
  });

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox="0 0 600 400" className="w-full h-auto min-h-[300px]">
        <defs>
          {Object.entries(TYPE_COLORS).map(([key, color]) => (
            <radialGradient key={key} id={`glow-${key}`}>
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>

        {/* Connection lines */}
        {nodes.slice(1).map((node) => (
          <motion.line
            key={`line-${node.id}`}
            x1={centerX}
            y1={centerY}
            x2={node.x}
            y2={node.y}
            stroke={node.color}
            strokeWidth="1"
            strokeOpacity="0.2"
            strokeDasharray="4 4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
          />
        ))}

        {/* Nodes */}
        {nodes.map((node, i) => {
          const isCenter = node.type === "center";
          const r = isCenter ? 30 : 20;
          return (
            <motion.g
              key={node.id}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 + 0.3 }}
            >
              {/* Glow */}
              <circle cx={node.x} cy={node.y} r={r * 2} fill={`url(#glow-${node.type})`} />
              {/* Node circle */}
              <circle
                cx={node.x}
                cy={node.y}
                r={r}
                fill={`${node.color}15`}
                stroke={node.color}
                strokeWidth={isCenter ? 2 : 1}
              />
              {/* Label */}
              <text
                x={node.x}
                y={node.y + r + 14}
                textAnchor="middle"
                fill={node.color}
                fontSize={isCenter ? "11" : "9"}
                fontFamily="monospace"
                opacity="0.8"
              >
                {node.label.length > 15 ? node.label.slice(0, 15) + "…" : node.label}
              </text>
              {/* Icon text */}
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fill={node.color}
                fontSize={isCenter ? "12" : "10"}
                fontFamily="monospace"
                fontWeight="bold"
              >
                {isCenter ? "◉" : node.type === "breach" ? "⚠" : node.type === "social" ? "●" : "◆"}
              </text>
            </motion.g>
          );
        })}

        {/* Legend */}
        {Object.entries(TYPE_COLORS).slice(1).map(([type, color], i) => (
          <g key={type} transform={`translate(20, ${340 + i * 16})`}>
            <circle cx="5" cy="-3" r="4" fill={color} opacity="0.6" />
            <text x="14" y="0" fill="#666" fontSize="9" fontFamily="monospace">
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
