'use client';

import { useState, useEffect } from 'react';

/**
 * ContractStatus: Muestra el estado del contrato CarbonToken en el dashboard.
 *
 * - Estado del contrato (ACTIVO / PENDIENTE / ERROR)
 * - Contract ID (TXID) con enlace a WhatsOnChain
 * - Balance del Treasury Wallet en tiempo real
 * - Indicador de red (TestNet/MainNet)
 */

// Configuracion de red
const BSV_API_URL = process.env.NEXT_PUBLIC_BSV_API_URL
  || 'https://api.whatsonchain.com/v1/bsv/test';
const BSV_NETWORK = process.env.NEXT_PUBLIC_BSV_NETWORK || 'testnet';
const CONTRACT_TXID = process.env.NEXT_PUBLIC_CONTRACT_TXID
  || '8dc693f217a7c22478ccc3b2981728346558b6f06b67dd55c09c7c7d53d13232';
const TREASURY_ADDRESS = process.env.NEXT_PUBLIC_TREASURY_ADDRESS
  || 'msdA7FYLACuoN8kaTGWe2GBdHqzjiJJiAG';

// Tipo para el estado del componente
interface ContractState {
  status: 'ACTIVO' | 'PENDIENTE' | 'ERROR' | 'CARGANDO';
  treasuryBalance: number;
  lastChecked: string;
  txConfirmations: number;
}

export default function ContractStatus() {
  const [state, setState] = useState<ContractState>({
    status: 'CARGANDO',
    treasuryBalance: 0,
    lastChecked: '',
    txConfirmations: 0,
  });

  // Consultar estado del contrato y balance del Treasury
  useEffect(() => {
    async function fetchStatus() {
      try {
        // Consultar balance del Treasury Wallet
        const balanceRes = await fetch(
          `${BSV_API_URL}/address/${TREASURY_ADDRESS}/balance`
        );

        let balance = 0;
        if (balanceRes.ok) {
          const balanceData = await balanceRes.json();
          balance = (balanceData.confirmed || 0) + (balanceData.unconfirmed || 0);
        }

        // Consultar confirmaciones del contrato
        let confirmations = 0;
        try {
          const txRes = await fetch(`${BSV_API_URL}/tx/hash/${CONTRACT_TXID}`);
          if (txRes.ok) {
            const txData = await txRes.json();
            confirmations = txData.confirmations || 0;
          }
        } catch {
          // TX aun no en la red
        }

        setState({
          status: confirmations > 0 ? 'ACTIVO' : 'PENDIENTE',
          treasuryBalance: balance,
          lastChecked: new Date().toLocaleTimeString('es-ES'),
          txConfirmations: confirmations,
        });
      } catch {
        setState((prev) => ({
          ...prev,
          status: 'ERROR',
          lastChecked: new Date().toLocaleTimeString('es-ES'),
        }));
      }
    }

    // Consultar al montar y cada 30 segundos
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Colores segun estado
  const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
    ACTIVO: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    PENDIENTE: { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' },
    ERROR: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
    CARGANDO: { bg: 'bg-gray-50', text: 'text-gray-500', dot: 'bg-gray-400' },
  };

  const colors = statusColors[state.status];
  const explorerBase = BSV_NETWORK === 'testnet'
    ? 'https://test.whatsonchain.com'
    : 'https://whatsonchain.com';

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* Cabecera */}
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
            <span className="text-emerald-600 text-lg font-bold">C</span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">CarbonToken Contract</h3>
            <p className="text-xs text-gray-500">Carbon-Flow v1.0.0</p>
          </div>
        </div>

        {/* Badge de estado */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${colors.bg}`}>
          <span className={`w-2 h-2 rounded-full ${colors.dot} ${state.status === 'ACTIVO' ? 'animate-pulse' : ''}`} />
          <span className={`text-sm font-medium ${colors.text}`}>
            {state.status === 'CARGANDO' ? 'Verificando...' : `CONTRATO ${state.status}`}
          </span>
        </div>
      </div>

      {/* Contenido */}
      <div className="px-6 py-4 space-y-4">
        {/* Contract ID */}
        <div>
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Contract ID (TXID)
          </label>
          <div className="mt-1 flex items-center gap-2">
            <code className="text-sm text-gray-700 bg-gray-50 px-3 py-1.5 rounded-md font-mono truncate flex-1">
              {CONTRACT_TXID.slice(0, 12)}...{CONTRACT_TXID.slice(-12)}
            </code>
            <a
              href={`${explorerBase}/tx/${CONTRACT_TXID}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-600 hover:text-emerald-700 font-medium whitespace-nowrap"
            >
              Ver en WoC
            </a>
          </div>
        </div>

        {/* Grid de metricas */}
        <div className="grid grid-cols-3 gap-4">
          {/* Balance Treasury */}
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Treasury Balance</p>
            <p className="text-lg font-bold text-gray-900">
              {state.treasuryBalance.toLocaleString('es-ES')}
              <span className="text-sm font-normal text-gray-500 ml-1">sats</span>
            </p>
          </div>

          {/* Confirmaciones */}
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Confirmaciones</p>
            <p className="text-lg font-bold text-gray-900">{state.txConfirmations}</p>
          </div>

          {/* Red */}
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Red</p>
            <p className="text-lg font-bold text-gray-900 capitalize">
              {BSV_NETWORK}
            </p>
          </div>
        </div>

        {/* Treasury Address */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            Treasury: {' '}
            <a
              href={`${explorerBase}/address/${TREASURY_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline font-mono"
            >
              {TREASURY_ADDRESS.slice(0, 8)}...{TREASURY_ADDRESS.slice(-6)}
            </a>
          </span>
          <span>
            Actualizado: {state.lastChecked || '---'}
          </span>
        </div>
      </div>
    </div>
  );
}
