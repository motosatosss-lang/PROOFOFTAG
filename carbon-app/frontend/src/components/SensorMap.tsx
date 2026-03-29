'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * SensorMap: Mapa mundial con sensores Carbonchain y pulsos de emision.
 * Usa Leaflet via dynamic import (SSR-safe).
 * Cada TX entrante dispara un pulso animado CSS en el sensor correspondiente.
 */

export interface SensorMarker {
  id: string;
  city: string;
  lat: number;
  lng: number;
  co2_ppm?: number;
  temp_c?: number;
  active: boolean;
}

export interface MapPulseEvent {
  sensorId: string;
  txid: string;
  tonnage: number;
  timestamp: number;
}

interface SensorMapProps {
  sensors: SensorMarker[];
  pulses: MapPulseEvent[];
  selectedSensor?: string | null;
  onSensorClick?: (sensorId: string) => void;
}

// Default sensors from mission (5 original + extended)
export const DEFAULT_SENSORS: SensorMarker[] = [
  { id: 'SENSOR-CO2-001', city: 'Madrid',    lat: 40.4168, lng: -3.7038, active: true },
  { id: 'SENSOR-CO2-002', city: 'Amazonia',  lat: -3.4653, lng: -62.2159, active: true },
  { id: 'SENSOR-CO2-003', city: 'Singapur',  lat: 1.3521,  lng: 103.8198, active: true },
  { id: 'SENSOR-CO2-004', city: 'Londres',   lat: 51.5074, lng: -0.1278, active: true },
  { id: 'SENSOR-CO2-005', city: 'Sydney',    lat: -33.8688, lng: 151.2093, active: true },
  { id: 'SENSOR-CO2-006', city: 'Tokyo',     lat: 35.6762, lng: 139.6503, active: true },
  { id: 'SENSOR-CO2-007', city: 'Berlin',    lat: 52.5200, lng: 13.4050, active: true },
  { id: 'SENSOR-CO2-008', city: 'Nairobi',   lat: -1.2921, lng: 36.8219, active: true },
  { id: 'SENSOR-CO2-009', city: 'Vancouver', lat: 49.2827, lng: -123.1207, active: true },
  { id: 'SENSOR-CO2-010', city: 'Rio',       lat: -22.9068, lng: -43.1729, active: true },
];

export default function SensorMap({ sensors, pulses, selectedSensor, onSensorClick }: SensorMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const [loaded, setLoaded] = useState(false);

  // Initialize Leaflet map (dynamic import for SSR safety)
  useEffect(() => {
    if (!mapRef.current || leafletMapRef.current) return;

    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;

      // Fix Leaflet default icon paths for webpack/next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      if (cancelled || !mapRef.current) return;

      const map = L.map(mapRef.current, {
        center: [20, 0],
        zoom: 2,
        minZoom: 2,
        maxZoom: 8,
        zoomControl: false,
        attributionControl: false,
      });

      // Dark tile layer — CartoDB dark matter
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
      }).addTo(map);

      // Zoom control bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      leafletMapRef.current = map;
      setLoaded(true);
    })();

    return () => {
      cancelled = true;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Create/update sensor markers
  useEffect(() => {
    if (!leafletMapRef.current || !loaded) return;

    (async () => {
      const L = (await import('leaflet')).default;
      const map = leafletMapRef.current;

      // Remove old markers not in new sensor list
      const sensorIds = new Set(sensors.map((s) => s.id));
      markersRef.current.forEach((marker, id) => {
        if (!sensorIds.has(id)) {
          map.removeLayer(marker);
          markersRef.current.delete(id);
        }
      });

      // Add/update markers
      sensors.forEach((sensor) => {
        const isSelected = selectedSensor === sensor.id;
        const size = isSelected ? 16 : 10;

        const icon = L.divIcon({
          className: 'sensor-marker-icon',
          html: `
            <div class="sensor-dot ${sensor.active ? 'active' : 'inactive'} ${isSelected ? 'selected' : ''}"
                 style="width:${size}px;height:${size}px;">
              <div class="sensor-ping"></div>
            </div>
          `,
          iconSize: [size * 3, size * 3],
          iconAnchor: [size * 1.5, size * 1.5],
        });

        let marker = markersRef.current.get(sensor.id);
        if (marker) {
          marker.setLatLng([sensor.lat, sensor.lng]);
          marker.setIcon(icon);
        } else {
          marker = L.marker([sensor.lat, sensor.lng], { icon }).addTo(map);
          markersRef.current.set(sensor.id, marker);
        }

        // Tooltip
        marker.unbindTooltip();
        marker.bindTooltip(
          `<div style="text-align:center;font-family:monospace;">
            <strong style="color:#10B981;">${sensor.city}</strong><br/>
            ${sensor.co2_ppm ? `CO2: ${sensor.co2_ppm} ppm` : sensor.id}
            ${sensor.temp_c ? `<br/>${sensor.temp_c}°C` : ''}
          </div>`,
          { direction: 'top', offset: [0, -10], className: 'sensor-tooltip' }
        );

        marker.off('click');
        marker.on('click', () => onSensorClick?.(sensor.id));
      });
    })();
  }, [sensors, selectedSensor, loaded, onSensorClick]);

  // Handle pulse events — flash animation on sensor marker
  useEffect(() => {
    if (!loaded || pulses.length === 0) return;

    const latest = pulses[pulses.length - 1];
    const marker = markersRef.current.get(latest.sensorId);
    if (!marker) return;

    const el = marker.getElement();
    if (!el) return;

    const dot = el.querySelector('.sensor-dot');
    if (dot) {
      dot.classList.add('pulse-flash');
      setTimeout(() => dot.classList.remove('pulse-flash'), 600);
    }
  }, [pulses, loaded]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-gray-700/50">
      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />

      {/* Map container */}
      <div ref={mapRef} className="w-full h-full" style={{ background: '#0d1117' }} />

      {/* Sensor count badge */}
      <div className="absolute top-3 left-3 z-[1000] bg-gray-900/90 backdrop-blur px-3 py-1.5 rounded-lg border border-gray-700/50">
        <span className="text-xs text-gray-400">Sensores activos</span>
        <span className="ml-2 text-sm font-bold text-carbon">{sensors.filter((s) => s.active).length}</span>
      </div>

      {/* Custom styles for markers */}
      <style jsx global>{`
        .sensor-marker-icon {
          background: transparent !important;
          border: none !important;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sensor-dot {
          border-radius: 50%;
          background: #10B981;
          position: relative;
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.5);
          transition: all 0.3s ease;
        }
        .sensor-dot.inactive {
          background: #6B7280;
          box-shadow: 0 0 6px rgba(107, 114, 128, 0.3);
        }
        .sensor-dot.selected {
          background: #F59E0B;
          box-shadow: 0 0 20px rgba(245, 158, 11, 0.6);
        }
        .sensor-ping {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 100%;
          height: 100%;
          border-radius: 50%;
          border: 2px solid #10B981;
          animation: sensorPing 2s ease-out infinite;
          opacity: 0;
        }
        .sensor-dot.inactive .sensor-ping {
          display: none;
        }
        .sensor-dot.pulse-flash {
          background: #34D399 !important;
          box-shadow: 0 0 30px rgba(52, 211, 153, 0.8) !important;
          transform: scale(1.8);
        }
        .sensor-dot.pulse-flash .sensor-ping {
          animation: pulseFlash 0.6s ease-out;
          border-color: #34D399;
        }
        @keyframes sensorPing {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
          100% { transform: translate(-50%, -50%) scale(3); opacity: 0; }
        }
        @keyframes pulseFlash {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(5); opacity: 0; }
        }
        .sensor-tooltip {
          background: #1F2937 !important;
          border: 1px solid #374151 !important;
          border-radius: 8px !important;
          color: #E5E7EB !important;
          font-size: 12px !important;
          padding: 6px 10px !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.4) !important;
        }
        .sensor-tooltip::before {
          border-top-color: #374151 !important;
        }
      `}</style>
    </div>
  );
}
