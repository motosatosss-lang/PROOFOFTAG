'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

/**
 * SpsChart: Grafico de lineas en tiempo real
 * Muestra SPS (Satoshis Per Second) y TPS en una ventana de 60 segundos.
 * Ring buffer de 600 puntos (10 FPS x 60s).
 */

export interface SpsDataPoint {
  t: number;   // timestamp en ms
  sps: number; // satoshis por segundo
  tps: number; // transacciones por segundo
}

interface SpsChartProps {
  data: SpsDataPoint[];
  title?: string;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

function formatSps(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toString();
}

export default function SpsChart({ data, title = 'Velocidad de Ingresos (SPS)' }: SpsChartProps) {
  // Filtrar datos a ventana de 60s
  const chartData = useMemo(() => {
    const cutoff = Date.now() - 60_000;
    return data
      .filter((p) => p.t > cutoff)
      .map((p) => ({
        time: formatTime(p.t),
        t: p.t,
        sps: p.sps,
        tps: p.tps,
      }));
  }, [data]);

  if (chartData.length === 0) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
          {title}
        </h3>
        <div className="h-64 flex items-center justify-center text-gray-500">
          Esperando datos...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="time"
            stroke="#6B7280"
            tick={{ fill: '#9CA3AF', fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="sps"
            stroke="#6B7280"
            tick={{ fill: '#9CA3AF', fontSize: 11 }}
            tickFormatter={formatSps}
            orientation="left"
          />
          <YAxis
            yAxisId="tps"
            stroke="#6B7280"
            tick={{ fill: '#9CA3AF', fontSize: 11 }}
            orientation="right"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1F2937',
              border: '1px solid #374151',
              borderRadius: '8px',
            }}
            labelStyle={{ color: '#9CA3AF' }}
            formatter={(value: number, name: string) => [
              name === 'sps' ? `${value.toLocaleString()} sats/s` : `${value} tx/s`,
              name === 'sps' ? 'SPS' : 'TPS',
            ]}
          />
          <Legend
            wrapperStyle={{ paddingTop: '10px' }}
            formatter={(value: string) => (
              <span className="text-gray-400 text-xs">
                {value === 'sps' ? 'Satoshis/s' : 'TX/s'}
              </span>
            )}
          />
          <Line
            yAxisId="sps"
            type="monotone"
            dataKey="sps"
            stroke="#10B981"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="tps"
            type="monotone"
            dataKey="tps"
            stroke="#60A5FA"
            strokeWidth={1.5}
            strokeDasharray="5 5"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
