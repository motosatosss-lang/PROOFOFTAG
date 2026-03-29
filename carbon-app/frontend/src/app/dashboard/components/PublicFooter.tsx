'use client';

import ReadOnlyBanner from './ReadOnlyBanner';
import { useI18n } from '../i18n/context';

export default function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-white/5 bg-gray-950/80">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
          <img src="/images/logo-full.jpg" alt="CarbonChain" className="h-8" />

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
            <a href="https://whatsonchain.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              WhatsOnChain ↗
            </a>
          </div>
        </div>

        <div className="mb-6 py-4 border-y border-white/5">
          <ReadOnlyBanner position="inline" />
        </div>

        <div className="text-center text-xs text-gray-700 space-y-1">
          <p>{t('footer.copyright')}</p>
          <p>{t('footer.sources')}</p>
        </div>
      </div>
    </footer>
  );
}
