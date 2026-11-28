'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import { speakInLanguage, stopSpeech, localizeCropForSpeech } from '@/lib/speech';
import {
  CALENDAR_MONTHS,
  getCropMonthlyPlan,
  getCropLifecycleStages,
  getMonthActivityDots,
  getSeasonalFallbackCrops,
} from '@/data/farmingCalendarData';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function FarmingCalendarView({ user, farmProfile }) {
  const { t, language, translateCropName, translateStateName } = useTranslation();

  const translateStage = (label) => {
    if (!label) return '';
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    return t(`calendar.stages.${key}`) || label;
  };

  const translateMonthName = (name) => {
    if (!name) return '';
    return t(`calendar.months.${name.toLowerCase()}`) || name;
  };

  const now = new Date();
  const currentMonthIndex = now.getMonth();
  const currentSeasonId = CALENDAR_MONTHS[currentMonthIndex]?.seasonId || 'rabi';

  const [activeMonthIndex, setActiveMonthIndex] = useState(currentMonthIndex);
  const [selectedSeason, setSelectedSeason] = useState('all');
  const [showOtherCrops, setShowOtherCrops] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeMonthIndex]);

  // Farmer's saved crops
  const savedCrops = useMemo(() => {
    if (Array.isArray(farmProfile?.currentCrops) && farmProfile.currentCrops.length > 0) {
      return farmProfile.currentCrops.map((c) => c.trim()).filter(Boolean);
    }
    return ['Wheat', 'Mustard', 'Potato'];
  }, [farmProfile?.currentCrops]);

  const activeMonth = CALENDAR_MONTHS[activeMonthIndex] || CALENDAR_MONTHS[0];
  const activeMonthShort =
    t(`calendar.months.${(SHORT_MONTHS[activeMonthIndex] || 'now').toLowerCase()}`) ||
    SHORT_MONTHS[activeMonthIndex] ||
    'Now';

  const savedCropPlans = useMemo(() => {
    return savedCrops
      .map((crop) => getCropMonthlyPlan(crop, activeMonthIndex))
      .filter((plan) => plan.tasks.length > 0);
  }, [savedCrops, activeMonthIndex]);

  const otherCropPlans = useMemo(() => {
    const savedLower = new Set(savedCrops.map((c) => c.toLowerCase()));
    const seasonalPool = Array.from(
      new Set([
        ...getSeasonalFallbackCrops(activeMonth.seasonId),
        ...(activeMonth.relevantCrops || []),
      ])
    ).filter((c) => !savedLower.has(c.toLowerCase()));

    return seasonalPool
      .map((crop) => getCropMonthlyPlan(crop, activeMonthIndex))
      .filter((plan) => plan.tasks.length > 0)
      .slice(0, 3);
  }, [savedCrops, activeMonth, activeMonthIndex]);

  const handleSeasonClick = (seasonId) => {
    setSelectedSeason(seasonId);
    if (seasonId !== 'all' && activeMonth.seasonId !== seasonId) {
      const firstInSeason = CALENDAR_MONTHS.find((m) => m.seasonId === seasonId);
      if (firstInSeason) {
        setActiveMonthIndex(firstInSeason.monthIndex);
      }
    }
  };

  // Web Speech API Read-Aloud
  const handleListen = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    const plansToRead = savedCropPlans.length > 0 ? savedCropPlans : otherCropPlans;
    let speechText = '';

    if (language === 'pa') {
      const stageMapPa = { Sowing: 'ਬਿਜਾਈ', Planting: 'ਬਿਜਾਈ', 'Growth & Water': 'ਵਾਧਾ ਅਤੇ ਸਿੰਚਾਈ', 'Earthing & Water': 'ਮਿੱਟੀ ਚੜ੍ਹਾਉਣਾ ਅਤੇ ਸਿੰਚਾਈ', 'Grain Fill': 'ਦਾਣੇ ਭਰਨਾ', 'Pod Fill': 'ਫਲੀਆਂ ਭਰਨਾ', 'Tuber Bulking': 'ਆਲੂ ਬਣਨਾ', Harvest: 'ਵਾਢੀ', Picking: 'ਚੁਗਾਈ', Branching: 'ਟਾਹਣੀਆਂ ਫੁੱਟਣਾ', Vegetative: 'ਵਧਣ ਦਾ ਸਮਾਂ', 'Boll Setting': 'ਟੀਂਡੇ ਬਣਨਾ', 'Nursery & Sow': 'ਪਨੀਰੀ ਅਤੇ ਬਿਜਾਈ', 'Tillering & Water': 'ਫੁਟਾਰਾ ਅਤੇ ਸਿੰਚਾਈ', 'Panicle / Grain': 'ਬੱਲੀਆਂ ਅਤੇ ਦਾਣੇ' };
      const parts = plansToRead.slice(0, 3).map((plan) => {
        const { stages, activeStageIndex } = getCropLifecycleStages(plan.crop, activeMonthIndex);
        const stageEn = stages[activeStageIndex]?.label || '';
        const stagePa = stageMapPa[stageEn] || stageEn;
        return `${localizeCropForSpeech(plan.crop, 'pa')} ਇਸ ਵੇਲੇ ${stagePa} ਦੇ ਪੜਾਅ ਵਿੱਚ ਹੈ।`;
      });
      speechText = `ਇਸ ਮਹੀਨੇ ਦੀਆਂ ਮੁੱਖ ਫ਼ਸਲ ਅਵਸਥਾਵਾਂ: ${parts.join(' ')}`;
    } else if (language === 'hi') {
      const stageMapHi = { Sowing: 'बुआई', Planting: 'रोपाई', 'Growth & Water': 'बढ़वार और सिंचाई', 'Earthing & Water': 'मिट्टी चढ़ाना और सिंचाई', 'Grain Fill': 'दाना भराव', 'Pod Fill': 'फली भराव', 'Tuber Bulking': 'कंद विकास', Harvest: 'कटाई', Picking: 'चुनाई', Branching: 'शाखाएं निकलना', Vegetative: 'वानस्पतिक बढ़वार', 'Boll Setting': 'टिंडे बनना', 'Nursery & Sow': 'नर्सरी और बुआई', 'Tillering & Water': 'कल्ले निकलना और सिंचाई', 'Panicle / Grain': 'बालियां और दाना' };
      const parts = plansToRead.slice(0, 3).map((plan) => {
        const { stages, activeStageIndex } = getCropLifecycleStages(plan.crop, activeMonthIndex);
        const stageEn = stages[activeStageIndex]?.label || '';
        const stageHi = stageMapHi[stageEn] || stageEn;
        return `${localizeCropForSpeech(plan.crop, 'hi')} अभी ${stageHi} के चरण में है।`;
      });
      speechText = `इस महीने के मुख्य फसल चरण: ${parts.join(' ')}`;
    } else {
      const parts = plansToRead.slice(0, 3).map((plan) => {
        const { stages, activeStageIndex } = getCropLifecycleStages(plan.crop, activeMonthIndex);
        return `${plan.crop} is in ${stages[activeStageIndex]?.label || 'active'} stage.`;
      });
      speechText = `${activeMonth.name} crop stage guide. ${parts.join(' ')}`;
    }

    speakInLanguage(speechText, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const seasonPills = [
    { id: 'all', label: t('calendar.allMonths') || 'All Months' },
    {
      id: 'rabi',
      label: `${t('calendar.seasons.rabi')}${currentSeasonId === 'rabi' ? ` • ${t('calendar.seasons.current')}` : ''}`,
    },
    {
      id: 'kharif',
      label: `${t('calendar.seasons.kharif')}${currentSeasonId === 'kharif' ? ` • ${t('calendar.seasons.current')}` : ''}`,
    },
    {
      id: 'zaid',
      label: `${t('calendar.seasons.zaid')}${currentSeasonId === 'zaid' ? ` • ${t('calendar.seasons.current')}` : ''}`,
    },
  ];

  // Extract 3 concise single-line notes: Stage, Water, Watch
  const getThreeNotes = (tasks = []) => {
    const stageTask =
      tasks.find((tk) => tk.type === 'sowing' || tk.type === 'harvest') || tasks[0];
    const waterTask = tasks.find((tk) => tk.type === 'water');
    const watchTask =
      tasks.find((tk) => tk.type === 'pest' || tk.type === 'fertilizer') || tasks[tasks.length - 1];

    return [
      stageTask && {
        icon: stageTask.type === 'harvest' ? '🌾' : '🌱',
        label: t('calendar.stageLabel'),
        text: stageTask.title,
      },
      waterTask && { icon: '💧', label: t('calendar.waterLabel'), text: waterTask.title },
      watchTask &&
        watchTask !== stageTask && {
          icon: watchTask.type === 'fertilizer' ? '🧪' : '🐛',
          label: t('calendar.watchLabel'),
          text: watchTask.title,
        },
    ]
      .filter(Boolean)
      .slice(0, 3);
  };

  const renderTimelineCard = (plan, isOther = false) => {
    const { stages, activeStageIndex } = getCropLifecycleStages(plan.crop, activeMonthIndex);
    const notes = getThreeNotes(plan.tasks);

    return (
      <div
        key={`${isOther ? 'other' : 'saved'}_${plan.crop}`}
        className={`rounded-2xl border p-5 shadow-xs space-y-4 ${
          isOther ? 'bg-[#FAF9F3] border-[#E0DDD0]' : 'bg-white border-[#E0DDD0]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-extrabold text-[#1F2A20] flex items-center gap-2">
            <span>🌾</span>
            <span>{translateCropName(plan.crop)}</span>
          </h3>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#245A3A]/10 text-[#245A3A]">
            {translateStage(stages[activeStageIndex]?.label)}
          </span>
        </div>

        {/* Visual Horizontal Lifecycle Timeline Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="grid grid-cols-4 gap-1.5">
            {stages.map((st, idx) => {
              const isActive = idx === activeStageIndex;
              return (
                <div key={st.label} className="flex flex-col items-center">
                  <div className="h-5 flex items-center justify-center">
                    {isActive && (
                      <span className="text-[10px] font-extrabold text-[#245A3A] whitespace-nowrap">
                        ▼ {t('calendar.nowLabel')} ({activeMonthShort})
                      </span>
                    )}
                  </div>
                  <div
                    className={`w-full h-2.5 rounded-full transition-all ${st.color} ${
                      isActive ? 'ring-2 ring-[#1F2A20]/40 scale-y-110' : 'opacity-45'
                    }`}
                  />
                  <span
                    className={`text-[10px] mt-1 text-center leading-tight ${
                      isActive ? 'font-extrabold text-[#1F2A20]' : 'font-medium text-[#5B6C5D]'
                    }`}
                  >
                    {st.short}: {translateStage(st.label)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Concise Single-Line Reference Notes (No Nested Boxes) */}
        <div className="pt-3 border-t border-[#E0DDD0] space-y-1.5 text-sm text-[#39473A]">
          {notes.map((n) => (
            <div key={n.label} className="flex items-center gap-2 truncate">
              <span className="shrink-0">{n.icon}</span>
              <span className="font-bold text-[#1F2A20] shrink-0">{n.label}:</span>
              <span className="truncate">{n.text}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Header + Language Switcher + Listen */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E0DDD0]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#245A3A]/10 text-xs font-bold text-[#245A3A]">
              <span>📅</span>
              <span>
                {farmProfile?.district && farmProfile?.state
                  ? `${farmProfile.district}, ${translateStateName(farmProfile.state)}`
                  : translateStateName(farmProfile?.state) || t('calendar.cropTimeline')}
              </span>
            </span>
            {!farmProfile?.currentCrops?.length && (
              <Link href="/my-farm" className="text-xs font-bold text-[#245A3A] hover:underline">
                {t('calendar.customizeCrops')}
              </Link>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('calendar.title') || 'Crop Farming Calendar'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleListen}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
              isSpeaking
                ? 'bg-[#245A3A] text-white border-[#245A3A] animate-pulse'
                : 'bg-white hover:bg-[#FAF9F3] text-[#1F2A20] border-[#E0DDD0] shadow-xs'
            }`}
          >
            <span>{isSpeaking ? '⏹️' : '🔊'}</span>
            <span>{isSpeaking ? t('calendar.stopBtn') || 'Stop' : t('calendar.listenBtn') || 'Listen'}</span>
          </button>
        </div>
      </div>

      {/* Season Filter Pills + 12-Month Interactive Strip */}
      <div className="bg-white rounded-2xl border border-[#E0DDD0] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {seasonPills.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => handleSeasonClick(sp.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  selectedSeason === sp.id
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'bg-[#F4F3E8] text-[#39473A] hover:bg-[#E0DDD0]'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#5B6C5D]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> {t('calendar.legendSowing')}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-500 inline-block" /> {t('calendar.legendIrrigation')}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> {t('calendar.legendHarvest')}
            </span>
          </div>
        </div>

        {/* 12-Month Strip */}
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {CALENDAR_MONTHS.map((m) => {
            const isSelected = m.monthIndex === activeMonthIndex;
            const isCurrentReal = m.monthIndex === currentMonthIndex;
            const inSelectedSeason = selectedSeason === 'all' || m.seasonId === selectedSeason;
            const dots = getMonthActivityDots(savedCrops, m.monthIndex);

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMonthIndex(m.monthIndex)}
                className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#245A3A] text-white border-[#245A3A] shadow-sm'
                    : inSelectedSeason
                    ? 'bg-[#FAF9F3] hover:bg-[#F4F3E8] text-[#1F2A20] border-[#E0DDD0]'
                    : 'bg-stone-50 text-stone-400 border-stone-200 opacity-60 hover:opacity-100'
                }`}
              >
                <span className="text-xs sm:text-sm font-extrabold">
                  {t(`calendar.months.${SHORT_MONTHS[m.monthIndex].toLowerCase()}`) ||
                    SHORT_MONTHS[m.monthIndex]}
                </span>
                {isCurrentReal && (
                  <span className={`text-[9px] font-bold uppercase ${isSelected ? 'text-[#D9A441]' : 'text-[#245A3A]'}`}>
                    {t('calendar.nowLabel')}
                  </span>
                )}
                <div className="flex items-center gap-1 mt-1.5 h-2">
                  {dots.includes('sowing') && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  {dots.includes('water') && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                  {dots.includes('harvest') && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Month Heading */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#1F2A20]">
          {translateMonthName(activeMonth.name)} — {activeMonth.subSeason}
        </h2>
      </div>

      {/* 3-Column Visual Crop Stage Timeline Grid */}
      {savedCropPlans.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {savedCropPlans.map((plan) => renderTimelineCard(plan, false))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E0DDD0] p-8 text-center space-y-2">
          <span className="text-3xl">🌱</span>
          <p className="text-base font-bold text-[#1F2A20]">
            {t('calendar.offSeasonMsg', {
              crops: savedCrops.map((c) => translateCropName(c)).join(', '),
              month: translateMonthName(activeMonth.name),
            })}
          </p>
        </div>
      )}

      {/* Optional 'Show Other Seasonal Crops' Toggle */}
      {otherCropPlans.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowOtherCrops((prev) => !prev)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-[#FAF9F3] border border-[#E0DDD0] text-sm font-bold text-[#245A3A] shadow-xs transition-all cursor-pointer"
            >
              <span>
                {showOtherCrops
                  ? t('calendar.hideOtherCrops') || 'Hide Other Seasonal Crops'
                  : `${t('calendar.showOtherCrops') || 'Show Other Seasonal Crops'} (${otherCropPlans.length})`}
              </span>
              <span>{showOtherCrops ? '▲' : '▼'}</span>
            </button>
          </div>

          {showOtherCrops && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {otherCropPlans.map((plan) => renderTimelineCard(plan, true))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
