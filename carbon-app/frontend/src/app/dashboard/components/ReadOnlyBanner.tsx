'use client';

import { useState, useEffect, useRef } from 'react';
import { useI18n } from '../i18n/context';

function generateTxid(): string {
  const hex = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 12; i++) s += hex[Math.floor(Math.random() * 16)];
  return s;
}

export default function ReadOnlyBanner({ position = 'top' }: { position?: 'top' | 'inline' }) {
  const { lang } = useI18n();
  const [tick, setTick] = useState(0);
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setTick((t) => t + 1);
        setVisible(true);
      }, 400);
    }, 4000);
    return () => clearInterval(timerRef.current);
  }, []);

  const cities = ['Madrid', 'London', 'Singapore', 'Sydney', 'Nairobi', 'Tokyo', 'Berlin', 'New York', 'Amazonia'];
  const city = cities[tick % cities.length];
  const txSnippet = generateTxid();
  const co2 = (385 + Math.floor(Math.random() * 40)).toString();

  const liveText = lang === 'es'
    ? `Sensor ${city} · ${co2} ppm CO2 · TX ${txSnippet}… · Registrado en BSV`
    : `Sensor ${city} · ${co2} ppm CO2 · TX ${txSnippet}… · Recorded on BSV`;

  if (position === 'inline') {
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-gray-600">
        <span className="flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-emerald-700 inline-block" />
          {lang === 'es' ? 'Panel público · Solo lectura' : 'Public dashboard · Read-only'}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/80 border-b border-white/5 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 py-1.5 flex items-center justify-center gap-3">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
          <span
            className={`text-xs text-gray-500 font-mono truncate transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
          >
            {liveText}
          </span>
        </span>
      </div>
    </div>
  );
}
