'use client';

import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';

export default function Footer() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#050C07] text-emerald-100/70 border-t border-emerald-500/15 pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-emerald-500/10">
          {/* Column 1: Brand Info */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-[#18442b] flex items-center justify-center text-white shadow-md shadow-emerald-950/50">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253"
                  />
                </svg>
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-white">
                  Krishi<span className="text-emerald-400">Mitra</span>
                </span>
                <p className="text-xs text-emerald-400/80 font-medium">{t('footer.tagline') || 'Smart Agriculture Platform'}</p>
              </div>
            </div>
            <p className="text-sm text-emerald-100/60 leading-relaxed">
              {t('footer.desc')}
            </p>
          </div>

          {/* Column 2: Platform Features */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-widest uppercase text-emerald-400">
              {t('footer.modulesTitle')}
            </h3>
            <ul className="space-y-2 text-sm text-emerald-100/70">
              <li>
                <Link href="/mandi-prices" className="hover:text-emerald-300 transition-colors">
                  {t('nav.mandiPrices') || 'Mandi Prices'}
                </Link>
              </li>
              <li>
                <Link href="/crop-suggestions" className="hover:text-emerald-300 transition-colors">
                  {t('nav.cropSuggestions') || 'Crop Advisory'}
                </Link>
              </li>
              <li>
                <Link href="/crop-doctor" className="hover:text-emerald-300 transition-colors">
                  {t('nav.doctor') || 'AI Crop Doctor'}
                </Link>
              </li>
              <li>
                <Link href="/nearby-mandis" className="hover:text-emerald-300 transition-colors">
                  {t('features.f4Title') || 'Nearby Mandis'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Navigation */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-widest uppercase text-emerald-400">
              {t('footer.navigationTitle')}
            </h3>
            <ul className="space-y-2 text-sm text-emerald-100/70">
              <li>
                <Link href="#how-it-works" className="hover:text-emerald-300 transition-colors">
                  {t('nav.howItWorks') || 'How It Works'}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-emerald-300 transition-colors">
                  {t('nav.login') || 'Sign In'}
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-emerald-300 transition-colors">
                  {t('auth.signupTitle') || 'Farmer Registration'}
                </Link>
              </li>
              <li>
                <Link href="/api/health" className="hover:text-emerald-300 transition-colors" target="_blank">
                  {t('footer.healthEndpoint')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Platform Information */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-widest uppercase text-emerald-400">
              {t('footer.projectInfoTitle')}
            </h3>
            <p className="text-xs text-emerald-100/60 leading-relaxed">
              {t('footer.projectDesc')}
            </p>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Disclaimer */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-emerald-300/40">
          <p>© {currentYear} KrishiMitra. {t('footer.rights')}</p>
          <p className="max-w-md text-center md:text-right">
            {t('footer.disclaimer')}
          </p>
        </div>
      </div>
    </footer>
  );
}
