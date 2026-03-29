import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import ContractStatus from '@/components/ContractStatus';
import LiveFeed from '@/components/LiveFeed';

/**
 * Dashboard: Pagina principal de Carbon-Flow
 * Muestra metricas en tiempo real, estado del contrato y live feed de transacciones
 */
export default function Dashboard() {
  return (
    <div>
      <Header title="Dashboard" />

      <div className="p-6 space-y-6">
        {/* Tarjetas de metricas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Creditos Emitidos"
            value="0"
            subtitle="Total acumulado"
            trend="neutral"
          />
          <StatCard
            title="TPS Actual"
            value="0.0"
            subtitle="Objetivo: 60+"
            trend="neutral"
          />
          <StatCard
            title="CO2 Compensado"
            value="0 ton"
            subtitle="Toneladas totales"
            trend="neutral"
          />
          <StatCard
            title="Fees Acumulados"
            value="0 sats"
            subtitle="Treasury Wallet"
            trend="neutral"
          />
        </div>

        {/* Layout 2 columnas: Contrato + Live Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Estado del contrato */}
          <ContractStatus />

          {/* Live Feed: ultimas 10 transacciones en tiempo real */}
          <LiveFeed />
        </div>
      </div>
    </div>
  );
}
