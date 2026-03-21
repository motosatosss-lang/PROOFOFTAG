import { NextResponse } from "next/server";

const COINGECKO_IDS: Record<string, string> = {
  BSV: "bitcoin-cash-sv",
  BTC: "bitcoin",
  BCH: "bitcoin-cash",
  ETH: "ethereum",
  SOL: "solana",
  XRP: "ripple",
};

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

async function fetchCryptoPrices(): Promise<TickerData[]> {
  const ids = Object.values(COINGECKO_IDS).join(",");
  const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`;

  try {
    const res = await fetch(url, {
      next: { revalidate: 30 },
      headers: { Accept: "application/json" },
    });

    if (!res.ok) throw new Error(`CoinGecko: ${res.status}`);

    const data = await res.json();
    const symbolMap = Object.fromEntries(
      Object.entries(COINGECKO_IDS).map(([sym, id]) => [id, sym])
    );

    return data.map((coin: any) => ({
      symbol: symbolMap[coin.id] || coin.symbol.toUpperCase(),
      price: coin.current_price ?? 0,
      change24h: coin.price_change_percentage_24h ?? 0,
      high24h: coin.high_24h ?? 0,
      low24h: coin.low_24h ?? 0,
      marketCap: coin.market_cap ?? 0,
      volume24h: coin.total_volume ?? 0,
      sparkline: coin.sparkline_in_7d?.price?.slice(-48) ?? [],
    }));
  } catch (e) {
    console.error("Crypto fetch error:", e);
    return [];
  }
}

async function fetchTraditionalAssets(): Promise<TickerData[]> {
  // Yahoo Finance API via query endpoint
  const symbols = [
    { yahoo: "^VIX", sym: "VIX" },
    { yahoo: "BZ=F", sym: "BRENT" },
    { yahoo: "^GSPC", sym: "SP500" },
    { yahoo: "GC=F", sym: "GOLD" },
    { yahoo: "SI=F", sym: "SILVER" },
  ];

  const results: TickerData[] = [];

  for (const { yahoo, sym } of symbols) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?interval=15m&range=2d`;
      const res = await fetch(url, {
        next: { revalidate: 60 },
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "application/json",
        },
      });

      if (!res.ok) {
        results.push({ symbol: sym, price: 0, change24h: 0, high24h: 0, low24h: 0 });
        continue;
      }

      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      const closes = data?.chart?.result?.[0]?.indicators?.quote?.[0]?.close?.filter((v: any) => v != null) ?? [];
      const price = meta?.regularMarketPrice ?? 0;
      const prevClose = meta?.chartPreviousClose ?? meta?.previousClose ?? price;
      const change = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;

      // Get high/low from intraday data
      const highs = data?.chart?.result?.[0]?.indicators?.quote?.[0]?.high?.filter((v: any) => v != null) ?? [];
      const lows = data?.chart?.result?.[0]?.indicators?.quote?.[0]?.low?.filter((v: any) => v != null) ?? [];

      results.push({
        symbol: sym,
        price,
        change24h: change,
        high24h: highs.length ? Math.max(...highs.slice(-24)) : price,
        low24h: lows.length ? Math.min(...lows.slice(-24)) : price,
        sparkline: closes.slice(-48),
      });
    } catch (e) {
      console.error(`Yahoo fetch error for ${sym}:`, e);
      results.push({ symbol: sym, price: 0, change24h: 0, high24h: 0, low24h: 0 });
    }
  }

  return results;
}

export async function GET() {
  const [crypto, traditional] = await Promise.all([
    fetchCryptoPrices(),
    fetchTraditionalAssets(),
  ]);

  // Reorder: BSV first, then rest
  const allAssets = [...crypto, ...traditional];
  const bsv = allAssets.find((a) => a.symbol === "BSV");
  const rest = allAssets.filter((a) => a.symbol !== "BSV");

  // Order the rest as requested
  const order = ["BTC", "BCH", "ETH", "SOL", "XRP", "VIX", "BRENT", "SP500", "GOLD", "SILVER"];
  rest.sort((a, b) => order.indexOf(a.symbol) - order.indexOf(b.symbol));

  return NextResponse.json({
    timestamp: Date.now(),
    bsv: bsv || { symbol: "BSV", price: 0, change24h: 0, high24h: 0, low24h: 0 },
    assets: rest,
  });
}
