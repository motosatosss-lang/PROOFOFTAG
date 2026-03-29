'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Sidebar: Navegacion principal de Carbon-Flow
 * Diseño oscuro (bg-gray-900), mobile-first responsive
 */

const navItems = [
  { href: '/', label: 'Dashboard', icon: '|||' },
  { href: '/mint', label: 'Mint', icon: '+C' },
  { href: '/marketplace', label: 'Marketplace', icon: '<>' },
  { href: '/portfolio', label: 'Portfolio', icon: '[]' },
  { href: '/verify', label: 'Verificar', icon: 'OK' },
  { href: '/chronicle', label: 'Chronicle', icon: 'CR' },
  { href: '/treasury', label: 'Treasury', icon: '$' },
  { href: '/analytics', label: 'Analytics', icon: '~~' },
  { href: '/admin/monitor', label: 'Monitor', icon: '>>' },
  { href: '/evidence-pack', label: 'Evidence Pack', icon: 'EP' },
  { href: '/stress-test', label: 'Terranode', icon: 'TN' },
  { href: '/prooftag', label: 'ProofTag', icon: 'PT' },
  { href: '/bento', label: 'CarbonChain 2.0', icon: 'CC' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-800">
        <h1 className="text-xl font-bold tracking-tight">
          <span className="text-emerald-400">Carbon</span>
          <span className="text-gray-300">-Flow</span>
        </h1>
        <p className="text-xs text-gray-500 mt-1">Creditos de carbono en BSV</p>
      </div>

      {/* Navegacion */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-colors duration-150
                ${isActive
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }
              `}
            >
              <span className="w-6 text-center font-mono text-xs opacity-70">
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-800">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-gray-500">BSV TestNet</span>
        </div>
      </div>
    </aside>
  );
}
