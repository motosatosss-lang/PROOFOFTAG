'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/Header';

/**
 * Marketplace: Listado y compra de creditos de carbono tokenizados.
 *
 * Muestra tokens disponibles para compra con:
 *   - Sensor de origen y ubicacion
 *   - Tonnage (CO2 representado)
 *   - Precio en satoshis
 *   - Vintage year
 *   - Estado de verificacion Merkle
 *   - Boton "Comprar ahora" (1 clic)
 */

// Tipo de listing del marketplace
interface MarketListing {
  id: string;
  seller: string;
  tokenRef: string;
  sensor: string;
  location: string;
  tonnage: number;
  pricePerTon: number;
  totalPrice: number;
  fee: number;
  vintage: number;
  merkleVerified: boolean;
  co2_ppm: number;
  listedAt: number;
  status: 'active' | 'sold' | 'cancelled';
}

// Datos simulados del marketplace (se reemplazaran por datos on-chain)
const MOCK_LISTINGS: MarketListing[] = [
  {
    id: 'listing-001',
    seller: 'n4kNy4...jmRNAN',
    tokenRef: 'a1b2c3d4e5f6...',
    sensor: 'SENSOR-CO2-002',
    location: 'Amazonia - Manaus',
    tonnage: 2.5,
    pricePerTon: 5000,
    totalPrice: 12500,
    fee: 125,
    vintage: 2026,
    merkleVerified: true,
    co2_ppm: 348.2,
    listedAt: Date.now() - 3600000,
    status: 'active',
  },
  {
    id: 'listing-002',
    seller: 'msdA7F...iJJiAG',
    tokenRef: 'b2c3d4e5f6a1...',
    sensor: 'SENSOR-CO2-004',
    location: 'Londres - Hyde Park',
    tonnage: 1.0,
    pricePerTon: 4200,
    totalPrice: 4200,
    fee: 42,
    vintage: 2025,
    merkleVerified: true,
    co2_ppm: 405.1,
    listedAt: Date.now() - 7200000,
    status: 'active',
  },
  {
    id: 'listing-003',
    seller: 'n165bP...H9Bzt',
    tokenRef: 'c3d4e5f6a1b2...',
    sensor: 'SENSOR-CO2-005',
    location: 'Sydney - Centennial Park',
    tonnage: 5.0,
    pricePerTon: 3800,
    totalPrice: 19000,
    fee: 190,
    vintage: 2026,
    merkleVerified: false,
    co2_ppm: 372.8,
    listedAt: Date.now() - 1800000,
    status: 'active',
  },
  {
    id: 'listing-004',
    seller: 'n4kNy4...jmRNAN',
    tokenRef: 'd4e5f6a1b2c3...',
    sensor: 'SENSOR-CO2-001',
    location: 'Madrid - Parque Retiro',
    tonnage: 0.8,
    pricePerTon: 4500,
    totalPrice: 3600,
    fee: 36,
    vintage: 2026,
    merkleVerified: true,
    co2_ppm: 385.4,
    listedAt: Date.now() - 900000,
    status: 'active',
  },
  {
    id: 'listing-005',
    seller: 'msdA7F...iJJiAG',
    tokenRef: 'e5f6a1b2c3d4...',
    sensor: 'SENSOR-CO2-003',
    location: 'Singapur - Marina Bay',
    tonnage: 3.2,
    pricePerTon: 3500,
    totalPrice: 11200,
    fee: 112,
    vintage: 2025,
    merkleVerified: true,
    co2_ppm: 418.6,
    listedAt: Date.now() - 5400000,
    status: 'active',
  },
];

// Nombres de sensores con iconos
const SENSOR_ICONS: Record<string, string> = {
  'SENSOR-CO2-001': 'ES',
  'SENSOR-CO2-002': 'BR',
  'SENSOR-CO2-003': 'SG',
  'SENSOR-CO2-004': 'GB',
  'SENSOR-CO2-005': 'AU',
};

export default function Marketplace() {
  const [listings, setListings] = useState<MarketListing[]>(MOCK_LISTINGS);
  const [buying, setBuying] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'verified' | 'cheapest'>('all');

  // Filtrar listings
  const filtered = listings
    .filter((l) => l.status === 'active')
    .filter((l) => {
      if (filter === 'verified') return l.merkleVerified;
      return true;
    })
    .sort((a, b) => {
      if (filter === 'cheapest') return a.pricePerTon - b.pricePerTon;
      return b.listedAt - a.listedAt; // Mas recientes primero
    });

  // Simular compra
  const handleBuy = async (listing: MarketListing) => {
    setBuying(listing.id);

    // Simular delay de transaccion (1-2 segundos)
    await new Promise((r) => setTimeout(r, 1500));

    // Marcar como vendido
    setListings((prev) =>
      prev.map((l) =>
        l.id === listing.id ? { ...l, status: 'sold' as const } : l
      )
    );

    setBuying(null);
    alert(
      `Compra exitosa!\n\n` +
      `Credito: ${listing.tonnage} ton CO2\n` +
      `Precio: ${listing.totalPrice.toLocaleString()} sats\n` +
      `Fee Treasury: ${listing.fee} sats (1%)\n` +
      `Sensor: ${listing.location}\n\n` +
      `TXID simulado: ${listing.id}-buy-${Date.now().toString(16)}`
    );
  };

  // Formatear tiempo relativo
  const timeAgo = (ts: number) => {
    const diff = Math.floor((Date.now() - ts) / 60000);
    if (diff < 60) return `hace ${diff}m`;
    return `hace ${Math.floor(diff / 60)}h`;
  };

  return (
    <div>
      <Header title="Marketplace" />

      <div className="p-6 space-y-6">
        {/* Barra de filtros */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {(['all', 'verified', 'cheapest'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === f
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f === 'all' && 'Todos'}
                {f === 'verified' && 'Verificados'}
                {f === 'cheapest' && 'Mas baratos'}
              </button>
            ))}
          </div>

          <p className="text-sm text-gray-500">
            {filtered.length} credito{filtered.length !== 1 ? 's' : ''} disponible{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Grid de listings */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* Header del card */}
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <span className="text-sm font-bold text-emerald-700">
                      {SENSOR_ICONS[listing.sensor] || '??'}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">
                      {listing.location}
                    </p>
                    <p className="text-xs text-gray-500">
                      {listing.sensor} | Vintage {listing.vintage}
                    </p>
                  </div>
                </div>

                {/* Badge verificacion */}
                {listing.merkleVerified ? (
                  <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full font-medium">
                    Verificado
                  </span>
                ) : (
                  <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full font-medium">
                    Sin verificar
                  </span>
                )}
              </div>

              {/* Datos del credito */}
              <div className="px-5 py-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-gray-500">Tonnage CO2</p>
                    <p className="text-lg font-bold text-gray-900">
                      {listing.tonnage} <span className="text-sm font-normal text-gray-500">ton</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">CO2 medido</p>
                    <p className="text-lg font-bold text-gray-900">
                      {listing.co2_ppm} <span className="text-sm font-normal text-gray-500">ppm</span>
                    </p>
                  </div>
                </div>

                {/* Precio */}
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex justify-between items-baseline">
                    <div>
                      <p className="text-xs text-gray-500">Precio por ton</p>
                      <p className="text-sm font-semibold text-gray-700">
                        {listing.pricePerTon.toLocaleString()} sats
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Total</p>
                      <p className="text-xl font-bold text-emerald-600">
                        {listing.totalPrice.toLocaleString()}
                        <span className="text-sm font-normal ml-1">sats</span>
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Fee Treasury: {listing.fee} sats (1%)
                  </p>
                </div>

                {/* Metadata */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Vendedor: {listing.seller}</span>
                  <span>{timeAgo(listing.listedAt)}</span>
                </div>
              </div>

              {/* Boton de compra */}
              <div className="px-5 py-3 border-t border-gray-100">
                <button
                  onClick={() => handleBuy(listing)}
                  disabled={buying === listing.id}
                  className={`w-full py-2.5 rounded-lg font-medium text-sm transition-all ${
                    buying === listing.id
                      ? 'bg-gray-200 text-gray-500 cursor-wait'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]'
                  }`}
                >
                  {buying === listing.id
                    ? 'Procesando transaccion...'
                    : `Comprar ahora — ${listing.totalPrice.toLocaleString()} sats`
                  }
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <p className="text-gray-500">No hay creditos disponibles con estos filtros.</p>
          </div>
        )}
      </div>
    </div>
  );
}
