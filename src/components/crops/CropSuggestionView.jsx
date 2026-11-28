'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import CropSuggestionCard from './CropSuggestionCard';

export default function CropSuggestionView({ initialData, user }) {
  const { t, translateStateName, translateUnit } = useTranslation();

  const [data, setData] = useState(initialData || {
    profileComplete: false,
    farmSummary: null,
    recommendations: [],
    otherSeasonCrops: [],
    message: '',
  });

  const [activeTab, setActiveTab] = useState('primary'); // 'primary' | 'other'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/crop-suggestions');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to refresh crop suggestions:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const farmSummary = data.farmSummary;
  const isProfileComplete = data.profileComplete;

  // Filter crops
  const rawList = activeTab === 'primary' ? data.recommendations : data.otherSeasonCrops;
  const filteredCrops = rawList.filter((crop) => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'cereal') return crop.category.toLowerCase().includes('cereal');
    if (selectedCategory === 'pulse') return crop.category.toLowerCase().includes('pulse') || crop.category.toLowerCase().includes('legume');
    if (selectedCategory === 'oilseed') return crop.category.toLowerCase().includes('oilseed');
    if (selectedCategory === 'horticulture') return crop.category.toLowerCase().includes('horticulture') || crop.category.toLowerCase().includes('cash');
    return true;
  });

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E0DDD0]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#245A3A]/10 text-xs font-semibold text-[#245A3A]">
            <span>🌾</span> {t('crops.badge') || 'Agronomic Decision Support'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('crops.title') || 'Personalized Crop Suggestions'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isProfileComplete && (
            <>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4F3E8] border border-[#E0DDD0] text-[#1F2A20] text-xs sm:text-sm font-semibold transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
              >
                <span className={isRefreshing ? 'animate-spin' : ''}>🔄</span>
                <span>{isRefreshing ? t('common.loading') || 'Refreshing...' : t('crops.refresh') || 'Recalculate'}</span>
              </button>

              <Link
                href="/my-farm"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
              >
                <span>⚙️</span>
                <span>{t('crops.editFarmProfile') || 'My Farm Settings'}</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Incomplete Farm Profile Guard */}
      {!isProfileComplete ? (
        <div className="p-8 sm:p-10 rounded-2xl bg-amber-50/80 border border-amber-200 text-center space-y-4 max-w-3xl mx-auto my-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-3xl mx-auto">
            🌾
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-amber-950">
              {t('crops.profileRequiredTitle') || 'Complete Your Farm Profile to Unlock Crop Suggestions'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-900 max-w-xl mx-auto leading-relaxed">
              {t('crops.profileRequiredDesc') ||
                'To generate scientifically validated crop recommendations, KrishiMitra evaluates your exact soil type, irrigation source, land area, and seasonal conditions. Please set up your farm details first.'}
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/my-farm"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>🌱</span>
              <span>{t('dashboard.completeProfile') || 'Set Up My Farm Profile Now'} →</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Farm Context Snapshot Bar */}
          <div className="bg-[#FAF9F3] p-4 sm:p-5 rounded-2xl border border-[#E0DDD0] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#245A3A] uppercase tracking-wider flex items-center gap-1.5">
                <span>📍</span>
                <span>{t('crops.farmContext') || 'Evaluated Farm Profile'}:</span>
              </span>
              <span className="text-[11px] text-[#5B6C5D]">
                {t('crops.locationLabel')} <strong>{farmSummary.district}, {translateStateName(farmSummary.state)}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="bg-white p-2.5 rounded-xl border border-[#E0DDD0]">
                <span className="text-[10px] font-semibold text-[#5B6C5D] block">
                  {t('farm.soilType') || 'Soil Type'}
                </span>
                <span className="font-bold text-[#1F2A20] truncate block">
                  {farmSummary.soilType}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-[#E0DDD0]">
                <span className="text-[10px] font-semibold text-[#5B6C5D] block">
                  {t('farm.waterSource') || 'Water Source'}
                </span>
                <span className="font-bold text-[#1F2A20] truncate block">
                  {farmSummary.irrigationSource}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-[#E0DDD0]">
                <span className="text-[10px] font-semibold text-[#5B6C5D] block">
                  {t('farm.season') || 'Target Season'}
                </span>
                <span className="font-bold text-[#245A3A] truncate block">
                  {farmSummary.farmingSeason}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-[#E0DDD0]">
                <span className="text-[10px] font-semibold text-[#5B6C5D] block">
                  {t('farm.landArea') || 'Farm Area'}
                </span>
                <span className="font-bold text-[#1F2A20] block">
                  {farmSummary.farmArea} {translateUnit(farmSummary.farmAreaUnit)}
                </span>
              </div>
            </div>
          </div>

          {/* Season Tabs & Category Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            {/* Season Switcher Tabs */}
            <div className="flex items-center gap-2 p-1 bg-white border border-[#E0DDD0] rounded-xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('primary')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'primary'
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'text-[#39473A] hover:bg-[#F4F3E8]'
                }`}
              >
                {t('crops.tabCurrentSeason') || 'Current Season Matches'} ({data.recommendations?.length || 0})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('other')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'other'
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'text-[#39473A] hover:bg-[#F4F3E8]'
                }`}
              >
                {t('crops.tabOtherSeasons') || 'Other Seasons / Rotations'} ({data.otherSeasonCrops?.length || 0})
              </button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: t('crops.filterAll') || 'All Crops' },
                { id: 'cereal', label: t('crops.filterCereals') || 'Cereals' },
                { id: 'pulse', label: t('crops.filterPulses') || 'Pulses / Legumes' },
                { id: 'oilseed', label: t('crops.filterOilseeds') || 'Oilseeds' },
                { id: 'horticulture', label: t('crops.filterHorticulture') || 'Vegetables / Cash' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === c.id
                      ? 'bg-[#D9A441] text-[#1F2A20] font-bold shadow-xs'
                      : 'bg-white text-[#5B6C5D] border border-[#E0DDD0] hover:bg-[#F4F3E8]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Crop Cards Grid (Top 3 First + Show More Toggle) */}
          {filteredCrops.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {(showAllCrops ? filteredCrops : filteredCrops.slice(0, 3)).map((crop) => (
                  <CropSuggestionCard
                    key={crop.id}
                    crop={crop}
                    farmSummary={farmSummary}
                  />
                ))}
              </div>

              {filteredCrops.length > 3 && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllCrops(!showAllCrops)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-[#FAF9F3] border-2 border-[#245A3A]/30 text-[#245A3A] text-sm font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <span>
                      {showAllCrops
                        ? t('crops.showTopThree') || 'Show Top 3 Best Crops'
                        : `${t('crops.showMoreCrops') || 'Show More Suitable Crops'} (+${filteredCrops.length - 3})`}
                    </span>
                    <span>{showAllCrops ? '▲' : '▼'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center space-y-2 bg-white rounded-2xl border border-[#E0DDD0] p-8">
              <span className="text-3xl">🌾</span>
              <p className="text-sm font-semibold text-[#1F2A20]">
                {t('crops.noMatchesCategory') || 'No crops match the selected category in this view.'}
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-bold text-[#245A3A] hover:underline"
              >
                {t('crops.clearFilter') || 'Show All Recommended Crops'}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

