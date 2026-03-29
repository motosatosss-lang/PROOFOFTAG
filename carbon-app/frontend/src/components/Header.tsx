/**
 * Header: Barra superior con titulo de pagina, badge de red y boton de wallet
 */

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      {/* Titulo de pagina */}
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>

      <div className="flex items-center gap-4">
        {/* Badge de red */}
        <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-emerald-700">TestNet</span>
        </div>

        {/* Boton de wallet (placeholder) */}
        <button className="px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors">
          Conectar Wallet
        </button>
      </div>
    </header>
  );
}
