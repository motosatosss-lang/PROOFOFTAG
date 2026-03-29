'use client';

import { useI18n } from '../i18n/context';

export type TabId = 'dashboard' | 'whatIs' | 'impact' | 'fuel' | 'prooftag' | 'about';

interface DashboardNavProps {
  lastRefreshed: number;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export default function DashboardNav({ lastRefreshed, activeTab, onTabChange }: DashboardNavProps) {
  const { lang, setLang, t } = useI18n();

  function timeAgo(ts: number): string {
    if (!ts) return '';
    const secs = Math.floor((Date.now() - ts) / 1000);
    if (secs < 5) return lang === 'es' ? 'ahora' : 'just now';
    if (secs < 60) return `${secs}s`;
    return `${Math.floor(secs / 60)}m`;
  }

  const tabs: { id: TabId; labelKey: 'nav.dashboard' | 'nav.whatIs' | 'nav.impact' | 'nav.fuel' | 'nav.prooftag' | 'nav.about' }[] = [
    { id: 'dashboard', labelKey: 'nav.dashboard' },
    { id: 'whatIs', labelKey: 'nav.whatIs' },
    { id: 'impact', labelKey: 'nav.impact' },
    { id: 'fuel', labelKey: 'nav.fuel' },
    { id: 'prooftag', labelKey: 'nav.prooftag' },
    { id: 'about', labelKey: 'nav.about' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-950/90 backdrop-blur-md border-b border-white/5">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <img src="/images/logo-full.jpg" alt="CarbonChain" className="h-8 select-none flex-shrink-0" />

        {/* Tabs */}
        <div className="hidden md:flex items-center gap-1 mx-4 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none ${
                activeTab === tab.id
                  ? 'text-white font-semibold bg-white/10'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Language flags */}
          <div className="flex items-center gap-1 border border-white/10 rounded-full px-1.5 py-0.5">
            <button
              onClick={() => setLang('en')}
              className={`text-sm leading-none px-1.5 py-0.5 rounded-full transition-colors ${
                lang === 'en' ? 'bg-white/15' : 'opacity-50 hover:opacity-100'
              }`}
              title="English"
            >
              🇬🇧
            </button>
            <button
              onClick={() => setLang('es')}
              className={`text-sm leading-none px-1.5 py-0.5 rounded-full transition-colors ${
                lang === 'es' ? 'bg-white/15' : 'opacity-50 hover:opacity-100'
              }`}
              title="Español"
            >
              🇪🇸
            </button>
          </div>

          {lastRefreshed > 0 && (
            <span className="text-xs text-gray-700 hidden lg:block">
              {t('nav.updated')} {timeAgo(lastRefreshed)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 border border-emerald-500/20 bg-emerald-500/5 rounded-full px-3 py-1 text-xs text-emerald-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
            Mainnet
          </span>
        </div>
      </div>

      {/* Mobile tab bar */}
      <div className="md:hidden relative">
        <div className="flex items-center gap-1 px-4 pb-2 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-white font-semibold bg-white/10'
                  : 'text-gray-500 hover:text-white'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-gray-950 to-transparent pointer-events-none" />
      </div>
    </nav>
  );
}
