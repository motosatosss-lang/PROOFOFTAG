import SearchBar from "@/components/search-bar";
import { Shield, Eye, Lock, AlertTriangle } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Logo / Title */}
      <div className="text-center mb-12">
        <h1
          className="text-4xl md:text-6xl font-bold font-['Orbitron'] text-green-400 text-glow-green glitch-text mb-4"
          data-text="Digital Footprint Scanner"
        >
          Digital Footprint Scanner
        </h1>
        <p className="text-cyan-500/70 font-mono text-sm md:text-base max-w-xl mx-auto">
          {">"} Open Source Intelligence Tool — Scan public digital footprints across the internet
        </p>
        <div className="flex items-center justify-center gap-1 mt-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-mono text-green-600">SYSTEM ONLINE</span>
        </div>
      </div>

      {/* Search Bar */}
      <SearchBar />

      {/* Features */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-3xl mx-auto">
        {[
          { icon: <Eye className="w-5 h-5" />, label: "Social Profiles", desc: "15+ platforms" },
          { icon: <AlertTriangle className="w-5 h-5" />, label: "Data Breaches", desc: "HIBP & more" },
          { icon: <Shield className="w-5 h-5" />, label: "Web Mentions", desc: "DDG & Archive" },
          { icon: <Lock className="w-5 h-5" />, label: "Metadata", desc: "PGP, WHOIS, DNS" },
        ].map((feature) => (
          <div
            key={feature.label}
            className="text-center p-4 rounded-lg border border-green-500/10 hover:border-green-500/30 transition-all hover:bg-green-500/5"
          >
            <div className="text-green-400 flex justify-center mb-2">{feature.icon}</div>
            <div className="font-mono text-sm text-green-300">{feature.label}</div>
            <div className="text-xs text-gray-600 font-mono">{feature.desc}</div>
          </div>
        ))}
      </div>

      {/* Disclaimer */}
      <div className="mt-16 max-w-2xl mx-auto text-center space-y-3">
        <div className="border border-amber-500/20 rounded-lg p-4 bg-amber-500/5">
          <p className="text-xs font-mono text-amber-500/80">
            <span className="font-bold">⚠ ETHICAL USE DISCLAIMER</span>
          </p>
          <div className="text-xs font-mono text-gray-500 mt-2 space-y-1">
            <p>This tool only accesses publicly available information on the internet.</p>
            <p>Use it to audit your own digital footprint or with the explicit permission of the data subject.</p>
            <p>We are not responsible for misuse of this tool. Comply with privacy laws in your jurisdiction (GDPR, CCPA, etc.).</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-4 text-xs font-mono text-gray-600">
          <a href="https://www.eff.org/issues/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors">
            🔗 Reduce your footprint
          </a>
          <a href="https://haveibeenpwned.com/" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors">
            🔗 Have I Been Pwned
          </a>
          <a href="https://privacy.net/analyzer/" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 transition-colors">
            🔗 Privacy Analyzer
          </a>
        </div>

        <p className="text-xs text-gray-700 font-mono mt-4">
          v1.0.0 — Built for educational & ethical security research
        </p>
      </div>
    </main>
  );
}
