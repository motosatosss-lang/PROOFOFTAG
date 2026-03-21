"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LogEntry {
  id: number;
  timestamp: string;
  module: string;
  message: string;
  type: "info" | "success" | "error" | "warning";
}

const MODULES = [
  { name: "SOCIAL_SCANNER", messages: ["Initializing social media scanner...", "Checking GitHub API...", "Scanning Twitter/X...", "Querying Reddit API...", "Checking LinkedIn profiles...", "Scanning Instagram...", "Checking TikTok...", "Scanning Dev.to...", "Module complete ✓"] },
  { name: "BREACH_CHECKER", messages: ["Initializing breach database scanner...", "Querying HIBP database...", "Checking public breach directories...", "Cross-referencing data dumps...", "Module complete ✓"] },
  { name: "WEB_SCRAPER", messages: ["Initializing web scraper...", "Querying DuckDuckGo API...", "Searching Wayback Machine CDX...", "Parsing web results...", "Module complete ✓"] },
  { name: "META_RESOLVER", messages: ["Initializing metadata resolver...", "Checking Gravatar profile...", "Querying PGP keyservers...", "Searching OpenCorporates...", "Module complete ✓"] },
];

export default function ScanAnimation({ onComplete }: { onComplete?: () => void }) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState(0);
  const [currentModule, setCurrentModule] = useState(0);
  const terminalRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const allMessages: { module: string; message: string; delay: number }[] = [];
    let delay = 0;

    MODULES.forEach((mod, mi) => {
      mod.messages.forEach((msg, i) => {
        allMessages.push({ module: mod.name, message: msg, delay });
        delay += 200 + Math.random() * 300;
        if (i === mod.messages.length - 1) {
          allMessages.push({ module: "SYSTEM", message: `[${mi + 1}/${MODULES.length}] Module ${mod.name} finished`, delay });
          delay += 100;
        }
      });
    });

    const total = allMessages.length;

    allMessages.forEach((entry, index) => {
      setTimeout(() => {
        if (!mounted) return;
        const now = new Date();
        const ts = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`;
        const isComplete = entry.message.includes("✓");
        const isError = entry.message.includes("✗");
        setLogs((prev) => [
          ...prev,
          {
            id: logIdRef.current++,
            timestamp: ts,
            module: entry.module,
            message: entry.message,
            type: isComplete ? "success" : isError ? "error" : "info",
          },
        ]);
        setProgress(((index + 1) / total) * 100);
        setCurrentModule(Math.floor((index / total) * MODULES.length));
        if (index === total - 1 && onComplete) {
          setTimeout(onComplete, 500);
        }
      }, entry.delay);
    });

    return () => { mounted = false; };
  }, [onComplete]);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs font-mono text-green-600 mb-1">
          <span>SCANNING MODULES: {currentModule + 1}/{MODULES.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-black/60 rounded-full border border-green-500/20 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{
              background: "linear-gradient(90deg, #00ff41, #00d4ff)",
              boxShadow: "0 0 10px #00ff41",
            }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Terminal */}
      <div className="rounded-lg border border-green-500/30 bg-black/80 backdrop-blur overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2 border-b border-green-500/20 bg-green-500/5">
          <div className="w-3 h-3 rounded-full bg-red-500/60" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
          <div className="w-3 h-3 rounded-full bg-green-500/60" />
          <span className="ml-2 text-xs font-mono text-green-600">osint-scanner — bash</span>
        </div>

        <div
          ref={terminalRef}
          className="p-4 h-72 overflow-y-auto font-mono text-sm space-y-1 scrollbar-thin scrollbar-thumb-green-800 scrollbar-track-transparent"
        >
          <div className="text-green-600 mb-2">
            {`> Initializing Digital Footprint Scanner v1.0...`}
          </div>

          <AnimatePresence>
            {logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex gap-2 ${
                  log.type === "success"
                    ? "text-green-400"
                    : log.type === "error"
                    ? "text-red-400"
                    : log.type === "warning"
                    ? "text-amber-400"
                    : "text-green-600"
                }`}
              >
                <span className="text-green-700/60 shrink-0">[{log.timestamp}]</span>
                <span className="text-cyan-500/80 shrink-0">[{log.module}]</span>
                <span>{log.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Blinking cursor */}
          <div className="flex items-center gap-1 text-green-400 mt-1">
            <span>{">"}</span>
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="w-2 h-4 bg-green-400 inline-block"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
