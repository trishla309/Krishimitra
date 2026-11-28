'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import { CALENDAR_MONTHS, getCropMonthlyPlan, getCropLifecycleStages } from '@/data/farmingCalendarData';
import { speakInLanguage, stopSpeech, localizeCropForSpeech } from '@/lib/speech';
import { getPreferences, formatPriceInPreferredUnit } from '@/lib/preferences';

export default function DashboardContent({
  user,
  farmProfile,
  isProfileComplete,
  savedCropPrices = [],
  nearbyPreview = null,
}) {
  const { t, language, translateCropName, translateStateName, translateUnit } = useTranslation();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [weightUnit, setWeightUnit] = useState('quintal');
  const [transportRate, setTransportRate] = useState(25);

  const now = new Date();
  const currentMonthIndex = now.getMonth();
  const rawMonthName = CALENDAR_MONTHS[currentMonthIndex]?.name || 'This Month';
  const currentMonthName =
    t(`calendar.months.${rawMonthName.toLowerCase()}`) || rawMonthName;

  useEffect(() => {
    const prefs = getPreferences();
    if (prefs.weightUnit) setWeightUnit(prefs.weightUnit);
    if (typeof prefs.defaultTransportRate === 'number') setTransportRate(prefs.defaultTransportRate);

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Compute #1 Net-Profit Local Mandi Today (using 50 Qtl baseline & ₹25/km transport)
  const bestLocalMandi = useMemo(() => {
    const mandis = nearbyPreview?.mandis || [];
    if (mandis.length === 0) return null;

    let best = null;
    let bestNet = -1;
    for (const m of mandis) {
      const dist = m.approxDistanceKm || 15;
      const net = Math.round(50 * (m.modalPrice || 0) - dist * transportRate);
      if (net > bestNet) {
        bestNet = net;
        best = { ...m, estNetCash50Qtl: net };
      }
    }
    return best;
  }, [nearbyPreview, transportRate]);

  // Top 2 current-month crop lifecycle stages for the farmer's saved crops
  const topCropStages = useMemo(() => {
    const crops =
      Array.isArray(farmProfile?.currentCrops) && farmProfile.currentCrops.length > 0
        ? farmProfile.currentCrops
        : ['Wheat', 'Mustard', 'Potato'];

    return crops.slice(0, 3).map((crop) => {
      const { stages, activeStageIndex } = getCropLifecycleStages(crop, currentMonthIndex);
      const plan = getCropMonthlyPlan(crop, currentMonthIndex);
      const primaryTask = plan.tasks[0];
      return {
        crop,
        stageLabel: stages[activeStageIndex]?.label || 'Active Growth',
        stageColor: stages[activeStageIndex]?.color || 'bg-emerald-500',
        note: primaryTask ? `${primaryTask.title}` : 'Monitor field moisture',
      };
    });
  }, [farmProfile?.currentCrops, currentMonthIndex]);

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  // Web Speech API Morning Briefing
  const handleListen = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    const availableCrops = savedCropPrices.filter((c) => c.isAvailable).slice(0, 3);

    let text = '';
    if (language === 'pa') {
      const pRates = availableCrops
        .map((c) => `${localizeCropForSpeech(c.crop, 'pa')} ${Math.round(c.modalPrice)} ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ`)
        .join(', ');
      text = `ਨਮਸਤੇ ${user.fullName}। ਅੱਜ ਦੇ ਭਾਅ: ${pRates}। ${
        bestLocalMandi
          ? `ਸਭ ਤੋਂ ਵਧੀਆ ਮੰਡੀ ${bestLocalMandi.market} ਹੈ, ਜਿੱਥੇ ਭਾਅ ${Math.round(bestLocalMandi.modalPrice)} ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਹੈ।`
          : ''
      }`;
    } else if (language === 'hi') {
      const hRates = availableCrops
        .map((c) => `${localizeCropForSpeech(c.crop, 'hi')} ${Math.round(c.modalPrice)} रुपये प्रति क्विंटल`)
        .join(', ');
      text = `नमस्ते ${user.fullName}। आज के भाव: ${hRates}। ${
        bestLocalMandi
          ? `सबसे अच्छी मंडी ${bestLocalMandi.market} है, जहाँ भाव ${Math.round(bestLocalMandi.modalPrice)} रुपये प्रति क्विंटल है।`
          : ''
      }`;
    } else {
      const rateParts = availableCrops.map((c) => `${c.crop} ₹${Math.round(c.modalPrice)} per quintal`);
      const mandiNote = bestLocalMandi
        ? `${bestLocalMandi.market} Mandi is best at ₹${Math.round(bestLocalMandi.modalPrice)} per quintal.`
        : '';
      text = `Namaste ${user.fullName}. Today's rates: ${rateParts.join(', ')}. ${mandiNote}`;
    }

    speakInLanguage(text, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const firstName = user?.fullName?.split(' ')[0] || 'Farmer';
  const locationText = isProfileComplete
    ? `${farmProfile.village ? `${farmProfile.village}, ` : ''}${farmProfile.district}, ${translateStateName(farmProfile.state)}`
    : t('dashboard.setFarmLocation');
  const farmMetaText = isProfileComplete
    ? `${farmProfile.farmArea} ${translateUnit(farmProfile.farmAreaUnit === 'hectare' ? 'Ha' : 'Acres')} • ${farmProfile.soilType}`
    : '';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Compact Top Strip */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#245A3A] to-[#1a442b] text-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {t('dashboard.namaste')}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-white/90 font-medium">
            📍 {locationText}
            {farmMetaText ? ` (${farmMetaText})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Audio Briefing Button */}
          <button
            type="button"
            onClick={handleListen}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isSpeaking
                ? 'bg-[#D9A441] text-[#1F2A20] border-[#D9A441] animate-pulse'
                : 'bg-white/15 hover:bg-white/25 text-white border-white/20'
            }`}
          >
            <span>{isSpeaking ? '⏹️' : '🔊'}</span>
            <span>{isSpeaking ? t('dashboard.stop') : t('dashboard.listen')}</span>
          </button>

          {/* Small Edit Farm Button */}
          <Link
            href="/my-farm"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#245A3A] hover:bg-[#FAF9F3] text-xs font-bold transition-colors shadow-xs"
          >
            <span>⚙️</span>
            <span>{isProfileComplete ? t('dashboard.editFarm') : t('dashboard.setFarm')}</span>
          </Link>
        </div>
      </div>

      {/* Priority #1 — Today's Rates for Your Crops (4-Card Grid) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1F2A20]">
            📊 {t('dashboard.todaysRatesForCrops')}
          </h2>
          <Link href="/mandi-prices" className="text-xs font-bold text-[#245A3A] hover:underline">
            {t('dashboard.allRates')}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {savedCropPrices.map((item) => (
            <div
              key={item.crop}
              className="bg-white p-5 rounded-2xl border border-[#E0DDD0] shadow-xs flex flex-col justify-between space-y-3 hover:border-[#245A3A]/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-[#1F2A20]">
                    {translateCropName(item.crop)}
                  </h3>
                  <p className="text-xs text-[#5B6C5D] truncate">
                    {item.isAvailable ? `${item.market}, ${item.district}` : t('dashboard.noLocalRecord')}
                  </p>
                </div>
                {item.arrivalDate && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
                      item.isOlderRate
                        ? 'text-amber-900 bg-amber-50 border-amber-200'
                        : 'text-[#5B6C5D] bg-[#FAF9F3] border-[#E0DDD0]'
                    }`}
                  >
                    {item.isOlderRate
                      ? `${t('dashboard.lastReported')}: ${formatShortDate(item.arrivalDate)}`
                      : formatShortDate(item.arrivalDate)}
                  </span>
                )}
              </div>

              {item.isAvailable ? (
                <div>
                  <div className="text-2xl font-black text-[#245A3A] font-mono">
                    {formatPriceInPreferredUnit(item.modalPrice, weightUnit).value}
                    <span className="text-xs font-semibold text-[#5B6C5D]">
                      {' '}
                      {translateUnit(formatPriceInPreferredUnit(item.modalPrice, weightUnit).unit)}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#39473A]">
                    (₹{item.perKgPrice} / {translateUnit('kg')})
                  </div>
                </div>
              ) : (
                <div className="text-sm font-semibold text-[#5B6C5D]">—</div>
              )}

              <Link
                href={`/nearby-mandis?commodity=${encodeURIComponent(item.crop)}`}
                className="text-xs font-bold text-[#245A3A] hover:underline pt-2 border-t border-[#E0DDD0] inline-flex items-center gap-1"
              >
                <span>{t('dashboard.whereToSell')}</span>
                <span>→</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Priority #2 — 2-Column Action Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Best Local Mandi Today */}
        <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#1F2A20]">
              📍 {t('dashboard.bestLocalMandiToday')}
            </h2>
            {bestLocalMandi && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-200">
                ★ {t('dashboard.bestNetProfit')}
              </span>
            )}
          </div>

          {bestLocalMandi ? (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between flex-wrap gap-2">
                <div>
                  <div className="text-xl font-black text-[#1F2A20]">
                    {bestLocalMandi.market} {t('dashboard.mandiSuffix')}
                  </div>
                  <div className="text-xs font-semibold text-[#5B6C5D] flex items-center gap-1.5 flex-wrap">
                    <span>
                      {bestLocalMandi.district}, {translateStateName(bestLocalMandi.state)} • ~{bestLocalMandi.approxDistanceKm} {translateUnit('km')}
                    </span>
                    {bestLocalMandi.isOlderRate ? (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-bold">
                        {t('dashboard.lastReported')}: {formatShortDate(bestLocalMandi.arrivalDate)}
                      </span>
                    ) : (
                      <span>• {formatShortDate(bestLocalMandi.arrivalDate)}</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-[#245A3A] font-mono">
                    ₹{Math.round(bestLocalMandi.modalPrice).toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-[#5B6C5D]"> / {translateUnit('Qtl')}</span>
                  </div>
                  <div className="text-xs font-bold text-[#39473A]">
                    (₹{bestLocalMandi.perKgPrice} / {translateUnit('kg')})
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E0DDD0] flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                  {translateCropName(nearbyPreview?.selectedCrop || 'Wheat')} •{' '}
                  {t('dashboard.estNetCash50Qtl', {
                    amount: bestLocalMandi.estNetCash50Qtl.toLocaleString('en-IN'),
                  })}
                </span>
                <Link
                  href="/nearby-mandis"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-bold transition-colors"
                >
                  <span>{t('dashboard.openMap')}</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="py-4 text-sm text-[#5B6C5D] flex items-center justify-between">
              <span>{t('dashboard.noLocalMandisYet')}</span>
              <Link href="/nearby-mandis" className="text-xs font-bold text-[#245A3A] hover:underline">
                {t('dashboard.openMap')} →
              </Link>
            </div>
          )}
        </div>

        {/* Right Card: Current Month Crop Stage */}
        <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#1F2A20]">
              📅 {t('dashboard.cropStageTitle', { month: currentMonthName })}
            </h2>
            <Link href="/calendar" className="text-xs font-bold text-[#245A3A] hover:underline">
              {t('dashboard.fullSchedule')}
            </Link>
          </div>

          <ul className="space-y-2.5">
            {topCropStages.map((st) => {
              const stageKey = st.stageLabel
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_|_$/g, '');
              const localStage = t(`calendar.stages.${stageKey}`) || st.stageLabel;
              return (
                <li
                  key={st.crop}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF9F3] border border-[#E0DDD0]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${st.stageColor}`} />
                    <span className="text-sm font-extrabold text-[#1F2A20] shrink-0">
                      {translateCropName(st.crop)}
                    </span>
                    <span className="text-xs text-[#5B6C5D] truncate">• {st.note}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#245A3A]/10 text-[#245A3A] shrink-0">
                    {localStage}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Priority #3 — 4 Visual Quick-Action Tiles (Crisp Green-Badged Vector Icons Matching Sidebar) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            href: '/crop-doctor',
            title: t('nav.doctor') || 'Crop Doctor',
            icon: (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
              </svg>
            ),
          },
          {
            href: '/nearby-mandis',
            title: t('nav.nearbyMandis') || 'Best Mandi Near Me',
            icon: (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
            ),
          },
          {
            href: '/price-prediction',
            title: t('nav.priceForecast') || 'Sell or Store?',
            icon: (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
              </svg>
            ),
          },
          {
            href: '/crop-suggestions',
            title: t('nav.cropSuggestions') || 'What to Sow?',
            icon: (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            ),
          },
        ].map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            prefetch={true}
            className="bg-white hover:bg-[#FAF9F3] border border-[#E0DDD0] hover:border-[#245A3A]/50 rounded-2xl p-5 shadow-xs flex flex-col items-center justify-center text-center gap-3 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#245A3A]/10 text-[#245A3A] group-hover:bg-[#245A3A] group-hover:text-white flex items-center justify-center transition-colors">
              {tile.icon}
            </div>
            <span className="text-sm sm:text-base font-extrabold text-[#1F2A20]">{tile.title}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
