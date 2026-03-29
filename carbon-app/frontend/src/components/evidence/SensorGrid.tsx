'use client';

/**
 * SensorGrid — Grid of sensor cards showing type, placement, stats.
 */

interface SensorInfo {
  id: string;
  name: string;
  type: string;
  placement: string;
  unit: string;
  calibration: { lastDate: string; nextDate: string; standard: string };
  stats: {
    readingCount: number;
    avgValue: number;
    minValue: number;
    maxValue: number;
    avgQualityScore: number;
  };
}

const typeIcons: Record<string, string> = {
  stack_co2: '🏭',
  ambient_co2: '🌬️',
  process_temp: '🌡️',
  humidity: '💧',
  pm25: '🫁',
  methane: '⚗️',
};

const typeLabels: Record<string, string> = {
  stack_co2: 'Stack CO₂',
  ambient_co2: 'Ambient CO₂',
  process_temp: 'Temperature',
  humidity: 'Humidity',
  pm25: 'PM2.5',
  methane: 'Methane',
};

export default function SensorGrid({ sensors }: { sensors: SensorInfo[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {sensors.map(sensor => (
        <SensorCard key={sensor.id} sensor={sensor} />
      ))}
    </div>
  );
}

function SensorCard({ sensor }: { sensor: SensorInfo }) {
  const icon = typeIcons[sensor.type] || '📡';
  const label = typeLabels[sensor.type] || sensor.type;
  const q = sensor.stats.avgQualityScore;
  const qColor = q >= 75 ? 'text-emerald-400' : q >= 50 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <div>
            <p className="text-sm font-semibold text-white">{label}</p>
            <p className="text-xs text-gray-500">{sensor.id}</p>
          </div>
        </div>
        <span className={`text-sm font-bold ${qColor}`}>{q}/100</span>
      </div>

      <p className="text-xs text-gray-400">{sensor.placement}</p>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-xs text-gray-500">Avg</p>
          <p className="text-sm font-semibold text-white">{sensor.stats.avgValue} {sensor.unit}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Range</p>
          <p className="text-sm font-semibold text-white">{sensor.stats.minValue}–{sensor.stats.maxValue}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Readings</p>
          <p className="text-sm font-semibold text-white">{sensor.stats.readingCount}</p>
        </div>
      </div>

      <p className="text-xs text-gray-600">
        Calibrated: {sensor.calibration.standard} (expires {sensor.calibration.nextDate})
      </p>
    </div>
  );
}
