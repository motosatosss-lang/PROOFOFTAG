import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Footprint Scanner | OSINT Tool",
  description:
    "Open Source Intelligence tool for scanning digital footprints across public internet sources.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-grid antialiased">
        {/* Particles */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                animationName: "float",
                animationDuration: `${8 + Math.random() * 12}s`,
                animationDelay: `${Math.random() * 10}s`,
                animationIterationCount: "infinite",
                animationTimingFunction: "linear",
              }}
            />
          ))}
        </div>

        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
