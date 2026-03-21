"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MiniSparkline } from "./mini-sparkline";

interface TickerData {
  symbol: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  marketCap?: number;
  volume24h?: number;
  sparkline?: number[];
}

interface ApiResponse {
  timestamp: number;
  bsv: TickerData;
  assets: TickerData[];
}

const ASSET_META: Record<string, { name: string; icon: string; color: string }> = {
  BSV: { name: "Bitcoin SV", icon: "₿", color: "#EAB308" },
  BTC: { name: "Bitcoin", icon: "₿", color: "#F7931A" },
  BCH: { name: "Bitcoin Cash", icon: "₿", color: "#0AC18E" },
  ETH: { name: "Ethereum", icon: "Ξ", color: "#627EEA" },
  SOL: { name: "Solana", icon: "◎", color: "#9945FF" },
  XRP: { name: "Ripple", icon: "✕", color: "#00AAE4" },
  VIX: { name: "Volatility Index", icon: "⚡", color: "#FF4444" },
  BRENT: { name: "Brent Crude Oil", icon: "🛢", color: "#D4A574" },
  SP500: { name: "S&P 500", icon: "📊", color: "#4CAF50" },
  GOLD: { name: "Gold", icon: "Au", color: "#FFD700" },
  SILVER: { name: "Silver", icon: "Ag", color: "#C0C0C0" },
};

const REFRESH_INTERVAL = 30_000; // 30 seconds

function formatPrice(price: number, symbol: string): string {
  if (price === 0) return "—";
  // Large prices (BTC, SP500, GOLD)
  if (price >= 1000) return price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (price >= 1) return price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return price.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

function formatMarketCap(mc?: number): string {
  if (!mc) return "";
  if (mc >= 1e12) return `$${(mc / 1e12).toFixed(2)}T`;
  if (mc >= 1e9) return `$${(mc / 1e9).toFixed(2)}B`;
  if (mc >= 1e6) return `$${(mc / 1e6).toFixed(2)}M`;
  return `$${mc.toLocaleString()}`;
}

export function TickerDashboard() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [prevPrices, setPrevPrices] = useState<Record<string, number>>({});
  const [flashMap, setFlashMap] = useState<Record<string, "up" | "down" | null>>({});
  const [time, setTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/ticker", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const newData: ApiResponse = await res.json();

      setData((prev) => {
        if (prev) {
          const newFlash: Record<string, "up" | "down" | null> = {};
          const allPrev = [prev.bsv, ...prev.assets];
          const allNew = [newData.bsv, ...newData.assets];

          allNew.forEach((asset) => {
            const old = allPrev.find((p) => p.symbol === asset.symbol);
            if (old && old.price !== asset.price) {
              newFlash[asset.symbol] = asset.price > old.price ? "up" : "down";
            }
          });

          if (Object.keys(newFlash).length > 0) {
            setFlashMap(newFlash);
            setTimeout(() => setFlashMap({}), 1500);
          }

          const prices: Record<string, number> = {};
          allPrev.forEach((a) => { prices[a.symbol] = a.price; });
          setPrevPrices(prices);
        }
        return newData;
      });

      setError(null);
      setIsLoading(false);
    } catch (e: any) {
      console.error("Fetch error:", e);
      setError(e.message);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    intervalRef.current = setInterval(fetchData, REFRESH_INTERVAL);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!data) {
    return <ErrorScreen message={error || "No data available"} />;
  }

  const bsv = data.bsv;
  const assets = data.assets;

  return (
    <div className="ticker-root">
      {/* Animated background */}
      <div className="ticker-bg" />
      <div className="ticker-grain" />

      {/* Top bar */}
      <header className="ticker-header">
        <div className="ticker-header-left">
          <div className="ticker-logo">
            <span className="ticker-logo-dot" />
            <span className="ticker-logo-text">LIVE MARKET</span>
          </div>
        </div>
        <div className="ticker-header-center">
          <div className="ticker-clock">
            {time.toLocaleTimeString("en-US", { hour12: false })}
          </div>
          <div className="ticker-date">
            {time.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </div>
        </div>
        <div className="ticker-header-right">
          <div className="ticker-status">
            <span className="ticker-pulse-dot" />
            <span>REAL-TIME</span>
          </div>
        </div>
      </header>

      {/* BSV Hero */}
      <section className="bsv-hero">
        <div className="bsv-hero-inner">
          <div className="bsv-glow" />
          <div className="bsv-content">
            <div className="bsv-label-row">
              <span className="bsv-icon">{ASSET_META.BSV.icon}</span>
              <div>
                <h1 className="bsv-symbol">BSV</h1>
                <p className="bsv-name">{ASSET_META.BSV.name}</p>
              </div>
            </div>

            <div className="bsv-price-row">
              <motion.span
                key={bsv.price}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className={`bsv-price ${flashMap.BSV === "up" ? "flash-green" : flashMap.BSV === "down" ? "flash-red" : ""}`}
              >
                ${formatPrice(bsv.price, "BSV")}
              </motion.span>

              <span className={`bsv-change ${bsv.change24h >= 0 ? "change-up" : "change-down"}`}>
                {bsv.change24h >= 0 ? "▲" : "▼"} {Math.abs(bsv.change24h).toFixed(2)}%
              </span>
            </div>

            <div className="bsv-stats">
              <div className="bsv-stat">
                <span className="bsv-stat-label">24H HIGH</span>
                <span className="bsv-stat-value">${formatPrice(bsv.high24h, "BSV")}</span>
              </div>
              <div className="bsv-stat-divider" />
              <div className="bsv-stat">
                <span className="bsv-stat-label">24H LOW</span>
                <span className="bsv-stat-value">${formatPrice(bsv.low24h, "BSV")}</span>
              </div>
              {bsv.marketCap ? (
                <>
                  <div className="bsv-stat-divider" />
                  <div className="bsv-stat">
                    <span className="bsv-stat-label">MKT CAP</span>
                    <span className="bsv-stat-value">{formatMarketCap(bsv.marketCap)}</span>
                  </div>
                </>
              ) : null}
              {bsv.volume24h ? (
                <>
                  <div className="bsv-stat-divider" />
                  <div className="bsv-stat">
                    <span className="bsv-stat-label">24H VOL</span>
                    <span className="bsv-stat-value">{formatMarketCap(bsv.volume24h)}</span>
                  </div>
                </>
              ) : null}
            </div>

            {bsv.sparkline && bsv.sparkline.length > 2 && (
              <div className="bsv-chart">
                <MiniSparkline
                  data={bsv.sparkline}
                  width={600}
                  height={100}
                  color={bsv.change24h >= 0 ? "#22c55e" : "#ef4444"}
                  fillOpacity={0.15}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Asset Grid */}
      <section className="asset-grid">
        {assets.map((asset, i) => {
          const meta = ASSET_META[asset.symbol] || { name: asset.symbol, icon: "•", color: "#888" };
          const isUp = asset.change24h >= 0;
          const flash = flashMap[asset.symbol];

          return (
            <motion.div
              key={asset.symbol}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`asset-card ${flash === "up" ? "card-flash-green" : flash === "down" ? "card-flash-red" : ""}`}
            >
              <div className="asset-card-top">
                <div className="asset-icon" style={{ color: meta.color }}>
                  {meta.icon}
                </div>
                <div className="asset-identity">
                  <span className="asset-symbol">{asset.symbol}</span>
                  <span className="asset-name">{meta.name}</span>
                </div>
                <span className={`asset-change ${isUp ? "change-up" : "change-down"}`}>
                  {isUp ? "▲" : "▼"} {Math.abs(asset.change24h).toFixed(2)}%
                </span>
              </div>

              <div className="asset-price-row">
                <motion.span
                  key={asset.price}
                  initial={{ scale: 1.05 }}
                  animate={{ scale: 1 }}
                  className="asset-price"
                >
                  ${formatPrice(asset.price, asset.symbol)}
                </motion.span>
              </div>

              {asset.sparkline && asset.sparkline.length > 2 && (
                <div className="asset-chart">
                  <MiniSparkline
                    data={asset.sparkline}
                    width={280}
                    height={50}
                    color={isUp ? "#22c55e" : "#ef4444"}
                    fillOpacity={0.1}
                  />
                </div>
              )}

              <div className="asset-range">
                <span className="asset-range-label">L ${formatPrice(asset.low24h, asset.symbol)}</span>
                <div className="asset-range-bar">
                  <div
                    className="asset-range-fill"
                    style={{
                      width: asset.high24h !== asset.low24h
                        ? `${((asset.price - asset.low24h) / (asset.high24h - asset.low24h)) * 100}%`
                        : "50%",
                      background: meta.color,
                    }}
                  />
                </div>
                <span className="asset-range-label">H ${formatPrice(asset.high24h, asset.symbol)}</span>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* Bottom ticker tape */}
      <footer className="ticker-tape">
        <div className="ticker-tape-inner">
          {[...assets, bsv, ...assets, bsv].map((asset, i) => (
            <span key={`${asset.symbol}-${i}`} className="tape-item">
              <span className="tape-symbol">{asset.symbol}</span>
              <span className="tape-price">${formatPrice(asset.price, asset.symbol)}</span>
              <span className={asset.change24h >= 0 ? "tape-up" : "tape-down"}>
                {asset.change24h >= 0 ? "+" : ""}{asset.change24h.toFixed(2)}%
              </span>
            </span>
          ))}
        </div>
      </footer>

      <style jsx>{`
        /* ====== ROOT ====== */
        .ticker-root {
          position: fixed;
          inset: 0;
          background: #000;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          font-family: 'SF Pro Display', -apple-system, 'Inter', 'Segoe UI', sans-serif;
          cursor: none;
          user-select: none;
        }

        /* ====== BACKGROUND ====== */
        .ticker-bg {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse 120% 60% at 50% 0%, rgba(234, 179, 8, 0.06) 0%, transparent 60%),
            radial-gradient(ellipse 80% 50% at 20% 100%, rgba(30, 58, 138, 0.08) 0%, transparent 50%),
            radial-gradient(ellipse 80% 50% at 80% 100%, rgba(88, 28, 135, 0.06) 0%, transparent 50%),
            #000;
          z-index: 0;
        }

        .ticker-grain {
          position: absolute;
          inset: 0;
          opacity: 0.015;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          background-size: 128px 128px;
          z-index: 1;
          pointer-events: none;
        }

        /* ====== HEADER ====== */
        .ticker-header {
          position: relative;
          z-index: 10;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.5vh 3vw;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .ticker-header-left, .ticker-header-right {
          flex: 1;
        }

        .ticker-header-right {
          display: flex;
          justify-content: flex-end;
        }

        .ticker-header-center {
          text-align: center;
        }

        .ticker-logo {
          display: flex;
          align-items: center;
          gap: 0.8vw;
        }

        .ticker-logo-dot {
          width: 0.6vw;
          height: 0.6vw;
          min-width: 8px;
          min-height: 8px;
          background: #EAB308;
          border-radius: 50%;
          box-shadow: 0 0 12px rgba(234, 179, 8, 0.6);
          animation: pulse-glow 2s ease-in-out infinite;
        }

        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 12px rgba(234, 179, 8, 0.6); }
          50% { box-shadow: 0 0 24px rgba(234, 179, 8, 0.9); }
        }

        .ticker-logo-text {
          font-size: clamp(14px, 1.2vw, 28px);
          font-weight: 700;
          letter-spacing: 0.3em;
          color: rgba(255, 255, 255, 0.7);
        }

        .ticker-clock {
          font-size: clamp(18px, 2vw, 48px);
          font-weight: 200;
          color: rgba(255, 255, 255, 0.9);
          letter-spacing: 0.15em;
          font-variant-numeric: tabular-nums;
        }

        .ticker-date {
          font-size: clamp(10px, 0.8vw, 18px);
          color: rgba(255, 255, 255, 0.35);
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .ticker-status {
          display: flex;
          align-items: center;
          gap: 0.5vw;
          font-size: clamp(10px, 0.9vw, 18px);
          color: rgba(34, 197, 94, 0.8);
          letter-spacing: 0.2em;
          font-weight: 500;
        }

        .ticker-pulse-dot {
          width: 0.5vw;
          height: 0.5vw;
          min-width: 6px;
          min-height: 6px;
          background: #22c55e;
          border-radius: 50%;
          animation: pulse-live 1.5s ease-in-out infinite;
        }

        @keyframes pulse-live {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }

        /* ====== BSV HERO ====== */
        .bsv-hero {
          position: relative;
          z-index: 10;
          padding: 2vh 3vw 1vh;
          flex-shrink: 0;
        }

        .bsv-hero-inner {
          position: relative;
          background: linear-gradient(135deg, rgba(234, 179, 8, 0.08) 0%, rgba(234, 179, 8, 0.02) 50%, rgba(0, 0, 0, 0.4) 100%);
          border: 1px solid rgba(234, 179, 8, 0.2);
          border-radius: 1.5vw;
          padding: 2.5vh 3vw;
          overflow: hidden;
        }

        .bsv-glow {
          position: absolute;
          top: -50%;
          left: -20%;
          width: 60%;
          height: 200%;
          background: radial-gradient(ellipse, rgba(234, 179, 8, 0.1) 0%, transparent 60%);
          pointer-events: none;
          animation: hero-glow 8s ease-in-out infinite;
        }

        @keyframes hero-glow {
          0%, 100% { transform: translateX(0); opacity: 0.5; }
          50% { transform: translateX(20%); opacity: 1; }
        }

        .bsv-content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          gap: 1vh;
        }

        .bsv-label-row {
          display: flex;
          align-items: center;
          gap: 1.2vw;
        }

        .bsv-icon {
          font-size: clamp(24px, 3vw, 72px);
          color: #EAB308;
          filter: drop-shadow(0 0 20px rgba(234, 179, 8, 0.4));
        }

        .bsv-symbol {
          font-size: clamp(28px, 3vw, 72px);
          font-weight: 800;
          color: #EAB308;
          letter-spacing: 0.1em;
          margin: 0;
          line-height: 1;
          text-shadow: 0 0 30px rgba(234, 179, 8, 0.3);
        }

        .bsv-name {
          font-size: clamp(10px, 1vw, 24px);
          color: rgba(234, 179, 8, 0.5);
          letter-spacing: 0.15em;
          text-transform: uppercase;
          margin: 0;
        }

        .bsv-price-row {
          display: flex;
          align-items: baseline;
          gap: 2vw;
        }

        .bsv-price {
          font-size: clamp(48px, 6vw, 140px);
          font-weight: 200;
          color: #fff;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
          transition: color 0.3s;
        }

        .bsv-price.flash-green { color: #22c55e; }
        .bsv-price.flash-red { color: #ef4444; }

        .bsv-change {
          font-size: clamp(18px, 2vw, 48px);
          font-weight: 600;
          letter-spacing: 0.05em;
        }

        .change-up { color: #22c55e; }
        .change-down { color: #ef4444; }

        .bsv-stats {
          display: flex;
          align-items: center;
          gap: 2vw;
          padding-top: 0.5vh;
        }

        .bsv-stat-label {
          display: block;
          font-size: clamp(8px, 0.7vw, 14px);
          color: rgba(255, 255, 255, 0.3);
          letter-spacing: 0.15em;
          text-transform: uppercase;
        }

        .bsv-stat-value {
          display: block;
          font-size: clamp(14px, 1.3vw, 30px);
          color: rgba(255, 255, 255, 0.8);
          font-weight: 500;
          font-variant-numeric: tabular-nums;
        }

        .bsv-stat-divider {
          width: 1px;
          height: 3vh;
          background: rgba(255, 255, 255, 0.1);
        }

        .bsv-chart {
          margin-top: 0.5vh;
        }

        /* ====== ASSET GRID ====== */
        .asset-grid {
          position: relative;
          z-index: 10;
          flex: 1;
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          grid-template-rows: repeat(2, 1fr);
          gap: 1vw;
          padding: 1.5vh 3vw;
          min-height: 0;
        }

        .asset-card {
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 1vw;
          padding: 1.5vh 1.2vw;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: all 0.4s ease;
          position: relative;
          overflow: hidden;
        }

        .asset-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          opacity: 0;
          transition: opacity 0.4s;
        }

        .asset-card:hover::before {
          opacity: 1;
        }

        .card-flash-green {
          border-color: rgba(34, 197, 94, 0.4) !important;
          box-shadow: 0 0 30px rgba(34, 197, 94, 0.1);
        }

        .card-flash-red {
          border-color: rgba(239, 68, 68, 0.4) !important;
          box-shadow: 0 0 30px rgba(239, 68, 68, 0.1);
        }

        .asset-card-top {
          display: flex;
          align-items: center;
          gap: 0.6vw;
        }

        .asset-icon {
          font-size: clamp(16px, 1.6vw, 36px);
          font-weight: 700;
          opacity: 0.9;
        }

        .asset-identity {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .asset-symbol {
          font-size: clamp(14px, 1.4vw, 32px);
          font-weight: 700;
          color: #fff;
          letter-spacing: 0.08em;
        }

        .asset-name {
          font-size: clamp(8px, 0.6vw, 14px);
          color: rgba(255, 255, 255, 0.35);
          letter-spacing: 0.05em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .asset-change {
          font-size: clamp(10px, 1vw, 22px);
          font-weight: 600;
          white-space: nowrap;
        }

        .asset-price-row {
          padding: 0.8vh 0 0.4vh;
        }

        .asset-price {
          font-size: clamp(20px, 2.4vw, 56px);
          font-weight: 300;
          color: #fff;
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.02em;
        }

        .asset-chart {
          flex: 1;
          min-height: 0;
          display: flex;
          align-items: center;
          opacity: 0.7;
        }

        .asset-range {
          display: flex;
          align-items: center;
          gap: 0.5vw;
        }

        .asset-range-label {
          font-size: clamp(7px, 0.55vw, 12px);
          color: rgba(255, 255, 255, 0.25);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .asset-range-bar {
          flex: 1;
          height: 3px;
          background: rgba(255, 255, 255, 0.08);
          border-radius: 2px;
          overflow: hidden;
        }

        .asset-range-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.5s ease;
        }

        /* ====== TICKER TAPE ====== */
        .ticker-tape {
          position: relative;
          z-index: 10;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          background: rgba(0, 0, 0, 0.6);
          overflow: hidden;
          height: 4vh;
          min-height: 32px;
          display: flex;
          align-items: center;
        }

        .ticker-tape-inner {
          display: flex;
          gap: 3vw;
          white-space: nowrap;
          animation: scroll-tape 60s linear infinite;
        }

        @keyframes scroll-tape {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        .tape-item {
          display: inline-flex;
          align-items: center;
          gap: 0.6vw;
          font-size: clamp(10px, 0.9vw, 20px);
        }

        .tape-symbol {
          color: rgba(255, 255, 255, 0.5);
          font-weight: 600;
          letter-spacing: 0.1em;
        }

        .tape-price {
          color: rgba(255, 255, 255, 0.8);
          font-variant-numeric: tabular-nums;
        }

        .tape-up { color: #22c55e; font-weight: 500; }
        .tape-down { color: #ef4444; font-weight: 500; }
      `}</style>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "#000",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "2vh",
    }}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        style={{
          width: "4vw",
          height: "4vw",
          border: "2px solid rgba(234, 179, 8, 0.2)",
          borderTopColor: "#EAB308",
          borderRadius: "50%",
        }}
      />
      <span style={{
        color: "rgba(255, 255, 255, 0.4)",
        fontSize: "clamp(12px, 1vw, 24px)",
        letterSpacing: "0.3em",
        textTransform: "uppercase",
      }}>
        Connecting to markets...
      </span>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "#000",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "2vh",
      color: "rgba(255, 255, 255, 0.5)",
      fontSize: "clamp(12px, 1vw, 24px)",
      letterSpacing: "0.2em",
    }}>
      <span style={{ color: "#ef4444" }}>CONNECTION ERROR</span>
      <span>{message}</span>
      <span style={{ fontSize: "0.7em", opacity: 0.5 }}>Retrying automatically...</span>
    </div>
  );
}
