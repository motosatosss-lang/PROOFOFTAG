"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Mail, User, Phone, AtSign, Globe } from "lucide-react";

const PLACEHOLDERS = [
  "Enter a username...",
  "Search by email address...",
  "Enter a full name...",
  "Search by phone number...",
  "Enter a domain...",
];

type ScanDepth = "quick" | "standard" | "deep";

function detectIcon(input: string) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) return <Mail className="w-5 h-5" />;
  if (/^\+?[\d\s\-().]{7,15}$/.test(input)) return <Phone className="w-5 h-5" />;
  if (/^[a-zA-Z0-9]([a-zA-Z0-9-]*\.)+[a-zA-Z]{2,}$/.test(input)) return <Globe className="w-5 h-5" />;
  if (/^@?[a-zA-Z0-9_.-]{2,30}$/.test(input) && !input.includes(" ")) return <AtSign className="w-5 h-5" />;
  if (input.length > 0) return <User className="w-5 h-5" />;
  return <Search className="w-5 h-5" />;
}

export default function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [depth, setDepth] = useState<ScanDepth>("standard");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = query.trim();
      if (!trimmed) return;
      router.push(`/results/${encodeURIComponent(trimmed)}?depth=${depth}`);
    },
    [query, depth, router]
  );

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={`relative flex items-center rounded-lg border transition-all duration-300 ${
            isFocused
              ? "border-cyan-400 shadow-[0_0_20px_rgba(0,212,255,0.3)]"
              : "border-green-500/30 hover:border-green-500/60"
          } bg-black/60 backdrop-blur-sm`}
        >
          <div className="pl-4 text-green-400">
            <AnimatePresence mode="wait">
              <motion.div
                key={query}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.15 }}
              >
                {detectIcon(query)}
              </motion.div>
            </AnimatePresence>
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={PLACEHOLDERS[placeholderIndex]}
            className="flex-1 bg-transparent px-4 py-4 text-green-300 font-mono text-lg placeholder:text-green-700 focus:outline-none"
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
          />

          <button
            type="submit"
            disabled={!query.trim()}
            className="px-6 py-4 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-mono font-bold transition-all duration-200 rounded-r-lg disabled:opacity-30 disabled:cursor-not-allowed border-l border-green-500/20"
          >
            SCAN
          </button>
        </div>
      </form>

      {/* Depth selector */}
      <div className="flex justify-center gap-4 mt-4">
        {(["quick", "standard", "deep"] as ScanDepth[]).map((d) => (
          <button
            key={d}
            onClick={() => setDepth(d)}
            className={`px-4 py-1.5 rounded font-mono text-sm uppercase tracking-wider transition-all duration-200 ${
              depth === d
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 shadow-[0_0_10px_rgba(0,212,255,0.2)]"
                : "text-green-600 hover:text-green-400 border border-transparent hover:border-green-500/30"
            }`}
          >
            {d === "quick" ? "⚡ Quick" : d === "standard" ? "🔍 Standard" : "🔬 Deep"}
          </button>
        ))}
      </div>
    </div>
  );
}
