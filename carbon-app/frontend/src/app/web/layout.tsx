import WebNav from '@/components/WebNav';

const footerColumns = [
  {
    title: 'Product',
    links: [
      { label: 'Dashboard', href: '/' },
      { label: 'Marketplace', href: '/marketplace' },
      { label: 'Impact', href: '/impact' },
    ],
  },
  {
    title: 'Protocol',
    links: [
      { label: 'Whitepaper', href: '/web/whitepaper' },
      { label: 'API Docs', href: '#' },
      { label: 'Chronicle', href: '/chronicle' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'GitHub', href: '#' },
      { label: 'BSV.lol', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of Service', href: '#' },
      { label: 'Privacy Policy', href: '#' },
    ],
  },
];

export default function WebLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-950 text-gray-100">
      {/* Navigation */}
      <WebNav />

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-gray-800 bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {/* Footer columns */}
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-gray-500 transition-colors duration-200 hover:text-emerald-400"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="mt-12 border-t border-gray-800 pt-8">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded bg-emerald-500/20">
                  <svg
                    className="h-4 w-4 text-emerald-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
                    />
                  </svg>
                </div>
                <span className="text-sm font-semibold text-emerald-400">
                  CarbonChain
                </span>
              </div>
              <p className="text-sm text-gray-500">
                &copy; 2026 CarbonChain Protocol. Powered by BSV.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
