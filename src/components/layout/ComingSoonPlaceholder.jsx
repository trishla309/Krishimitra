'use client';

import Link from 'next/link';
import DashboardSidebar from '@/components/layout/DashboardSidebar';
import { useTranslation } from '@/i18n/LanguageContext';

export default function ComingSoonPlaceholder({
  user,
  moduleKey,
  title,
  tagline,
  description,
  moduleBadge,
  phaseNumber,
  plannedFeatures = [],
}) {
  const { t } = useTranslation();

  const displayTitle = (moduleKey && t(`placeholders.${moduleKey}Title`)) || title;
  const displayTagline = (moduleKey && t(`placeholders.${moduleKey}Tagline`)) || tagline || t('placeholders.devUnderway');
  const displayDescription = (moduleKey && t(`placeholders.${moduleKey}Desc`)) || description;

  return (
    <div className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] flex flex-col lg:flex-row">
      <DashboardSidebar user={user} />

      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          <div className="space-y-2 pb-6 border-b border-[#E0DDD0]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D9A441]/15 text-xs font-semibold text-[#1F2A20] border border-[#D9A441]/30">
              <span>🚀</span> {moduleBadge || t('placeholders.upcomingModule')} • Phase {phaseNumber || '6+'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
              {displayTitle}
            </h1>
            <p className="text-sm text-[#39473A] max-w-3xl leading-relaxed">
              {displayTagline}
            </p>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4F7D45]">
                {t('placeholders.statusRoadmap')}
              </span>
              <h2 className="text-xl font-bold text-[#1F2A20]">
                {displayTitle} • {t('placeholders.devUnderway')}
              </h2>
              <p className="text-sm text-[#5B6C5D] leading-relaxed">
                {displayDescription}
              </p>
            </div>

            {plannedFeatures.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#E0DDD0]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2A20]">
                  {t('placeholders.plannedSpecs')}
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#39473A]">
                  {plannedFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF9F3] border border-[#E0DDD0]">
                      <span className="text-emerald-700 font-bold">✓</span>
                      <span className="text-xs sm:text-sm font-medium">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-4 border-t border-[#E0DDD0] flex flex-col sm:flex-row items-center justify-between gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                {t('common.backToDashboard')}
              </Link>
              <Link
                href="/my-farm"
                className="text-xs font-semibold text-[#245A3A] hover:underline"
              >
                {t('placeholders.ensureFarmProfile')}
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
