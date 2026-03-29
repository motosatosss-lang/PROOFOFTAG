'use client';

import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import AuthGuard from './AuthGuard';

/**
 * AppShell: Wrapper que muestra Sidebar para rutas internas,
 * layout limpio para rutas publicas (/impact), y AuthGuard
 * para rutas protegidas (/treasury, /admin).
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Rutas publicas sin Sidebar (landing pages)
  const isPublicRoute = pathname?.startsWith('/impact')
    || pathname?.startsWith('/bento')
    || pathname?.startsWith('/chronicle')
    || pathname?.startsWith('/web')
    || pathname?.startsWith('/verify')
    || pathname?.startsWith('/evidence-pack')
    || pathname?.startsWith('/stress-test')
    || pathname?.startsWith('/fuel')
    || pathname?.startsWith('/prooftag')
    || pathname?.startsWith('/dashboard'); // public read-only dashboard

  // Rutas protegidas que requieren login
  const isProtectedRoute = pathname?.startsWith('/treasury')
    || pathname?.startsWith('/admin');

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (isProtectedRoute) {
    return (
      <AuthGuard>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </AuthGuard>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
