import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Market Ticker",
  description: "Real-time financial market dashboard",
};

export default function TickerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="ticker-layout">
      {children}
    </div>
  );
}
