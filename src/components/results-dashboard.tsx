"use client";

import { motion } from "framer-motion";
import {
  Users,
  ShieldAlert,
  Globe,
  Database,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Shield,
  Map,
} from "lucide-react";
import type { SearchResults } from "@/lib/types";
import ThreatMeter from "./threat-meter";
import CategoryCard from "./category-card";
import Timeline from "./timeline";
import DigitalFootprintMap from "./digital-footprint-map";

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function ResultsDashboard({ results }: { results: SearchResults }) {
  const socialFound = results.social.filter((s) => s.exists);
  const socialNotFound = results.social.filter((s) => !s.exists);

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      className="w-full max-w-4xl mx-auto space-y-6"
    >
      {/* Hero: Executive Summary */}
      <motion.div
        variants={fadeUp}
        className="rounded-xl border border-cyan-500/20 bg-black/40 backdrop-blur-sm p-6"
      >
        <div className="flex flex-col md:flex-row items-center gap-8">
          <ThreatMeter score={results.exposureScore} riskLevel={results.riskLevel} />

          <div className="flex-1 space-y-4">
            <div>
              <h2 className="text-xl font-mono font-bold text-cyan-400">
                Scan Results for &quot;{results.query}&quot;
              </h2>
              <p className="text-sm font-mono text-gray-500 mt-1">
                Type: {results.inputType} | Depth: {results.scanDepth} | Scanned:{" "}
                {new Date(results.timestamp).toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Profiles", value: socialFound.length, color: "#00ff41" },
                { label: "Breaches", value: results.breaches.length, color: "#ff0040" },
                { label: "Mentions", value: results.webMentions.length, color: "#ffaa00" },
                { label: "Metadata", value: results.metadata.length, color: "#a855f7" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border p-3 text-center bg-black/30"
                  style={{ borderColor: `${stat.color}30` }}
                >
                  <div className="text-2xl font-mono font-bold" style={{ color: stat.color }}>
                    {stat.value}
                  </div>
                  <div className="text-xs font-mono text-gray-500">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Module status */}
            <div className="flex gap-2 flex-wrap">
              {results.modulesCompleted.map((m) => (
                <span key={m} className="flex items-center gap-1 text-xs font-mono text-green-500">
                  <CheckCircle2 className="w-3 h-3" /> {m}
                </span>
              ))}
              {results.modulesFailed.map((m) => (
                <span key={m} className="flex items-center gap-1 text-xs font-mono text-red-500">
                  <XCircle className="w-3 h-3" /> {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Social Profiles */}
      <motion.div variants={fadeUp}>
        <CategoryCard
          title="Social Profiles"
          icon={<Users className="w-5 h-5" />}
          count={socialFound.length}
          color="#00ff41"
          defaultOpen={true}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {socialFound.map((profile) => (
              <a
                key={profile.platform}
                href={profile.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-green-500/15 bg-black/30 hover:bg-green-500/5 transition-colors group"
              >
                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-400 font-mono font-bold text-sm">
                  {profile.platform.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-sm text-green-300 flex items-center gap-1">
                    {profile.platform}
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  {profile.profileData?.displayName && (
                    <div className="text-xs font-mono text-gray-500 truncate">
                      {profile.profileData.displayName}
                    </div>
                  )}
                  {profile.profileData?.bio && (
                    <div className="text-xs text-gray-600 truncate mt-0.5">
                      {profile.profileData.bio}
                    </div>
                  )}
                </div>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded ${
                    profile.confidence === "high"
                      ? "bg-green-500/20 text-green-400"
                      : "bg-yellow-500/20 text-yellow-400"
                  }`}
                >
                  {profile.confidence}
                </span>
              </a>
            ))}
          </div>

          {socialNotFound.length > 0 && (
            <details className="mt-4">
              <summary className="text-xs font-mono text-gray-600 cursor-pointer hover:text-gray-400">
                {socialNotFound.length} platforms checked — not found
              </summary>
              <div className="flex flex-wrap gap-2 mt-2">
                {socialNotFound.map((p) => (
                  <span key={p.platform} className="text-xs font-mono text-gray-700 px-2 py-1 rounded bg-white/5">
                    {p.platform}
                  </span>
                ))}
              </div>
            </details>
          )}
        </CategoryCard>
      </motion.div>

      {/* Data Breaches */}
      {results.breaches.length > 0 && (
        <motion.div variants={fadeUp}>
          <CategoryCard
            title="Data Breaches"
            icon={<ShieldAlert className="w-5 h-5" />}
            count={results.breaches.length}
            color="#ff0040"
            defaultOpen={true}
          >
            <Timeline breaches={results.breaches} />
          </CategoryCard>
        </motion.div>
      )}

      {/* Web Mentions */}
      {results.webMentions.length > 0 && (
        <motion.div variants={fadeUp}>
          <CategoryCard
            title="Web Mentions"
            icon={<Globe className="w-5 h-5" />}
            count={results.webMentions.length}
            color="#ffaa00"
          >
            <div className="space-y-3 mt-4">
              {results.webMentions.map((mention, i) => (
                <a
                  key={i}
                  href={mention.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 rounded-lg border border-amber-500/15 bg-black/30 hover:bg-amber-500/5 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-mono text-sm text-amber-300 truncate group-hover:text-amber-200">
                      {mention.title}
                    </h4>
                    <ExternalLink className="w-3 h-3 text-amber-500/50 shrink-0 ml-2" />
                  </div>
                  <p className="text-xs text-gray-400 line-clamp-2">{mention.snippet}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs font-mono text-gray-600">
                    <span>{mention.source}</span>
                    {mention.date && <span>{mention.date}</span>}
                  </div>
                </a>
              ))}
            </div>
          </CategoryCard>
        </motion.div>
      )}

      {/* Metadata */}
      {results.metadata.length > 0 && (
        <motion.div variants={fadeUp}>
          <CategoryCard
            title="Technical Metadata"
            icon={<Database className="w-5 h-5" />}
            count={results.metadata.length}
            color="#a855f7"
          >
            <div className="space-y-3 mt-4">
              {results.metadata.map((meta, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg border border-purple-500/15 bg-black/30"
                >
                  <h4 className="font-mono text-sm text-purple-300 mb-2">{meta.title}</h4>
                  <div className="space-y-1">
                    {Object.entries(meta.data).map(
                      ([key, value]) =>
                        value && (
                          <div key={key} className="flex text-xs font-mono">
                            <span className="text-gray-600 w-32 shrink-0">{key}:</span>
                            <span className="text-gray-400 break-all">{String(value)}</span>
                          </div>
                        )
                    )}
                  </div>
                  <div className="text-xs font-mono text-gray-600 mt-2">Source: {meta.source}</div>
                </div>
              ))}
            </div>
          </CategoryCard>
        </motion.div>
      )}

      {/* Connection Map */}
      <motion.div variants={fadeUp}>
        <CategoryCard
          title="Connection Map"
          icon={<Map className="w-5 h-5" />}
          count={socialFound.length + results.breaches.length + results.metadata.length}
          color="#00d4ff"
        >
          <div className="mt-4">
            <DigitalFootprintMap results={results} />
          </div>
        </CategoryCard>
      </motion.div>

      {/* Recommendations */}
      <motion.div
        variants={fadeUp}
        className="rounded-xl border border-cyan-500/20 bg-black/40 backdrop-blur-sm p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-cyan-400" />
          <h3 className="font-mono font-bold text-cyan-400">Privacy Recommendations</h3>
        </div>
        <div className="grid gap-2">
          {results.recommendations.map((rec, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 text-sm font-mono text-gray-300"
            >
              <span className="text-cyan-500 mt-0.5">▹</span>
              <span>{rec}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
