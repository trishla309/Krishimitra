'use client';

import { useState } from 'react';
import { useTranslation } from '@/i18n/LanguageContext';
import MandiPriceTable from './MandiPriceTable';
import PriceTrendsChart from './PriceTrendsChart';
import MandiCompareSection from './MandiCompareSection';

export default function MandiAnalyticsView({ initialTab = 'rates', initialData = null }) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-white border border-[#E0DDD0] rounded-2xl shadow-xs overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('rates')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'rates'
              ? 'bg-[#245A3A] text-white shadow-xs'
              : 'text-[#39473A] hover:bg-[#F4F3E8]'
          }`}
        >
          <span>📋</span>
          <span>{t('mandi.tabRates') || 'Live Mandi Rates'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('trends')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'trends'
              ? 'bg-[#245A3A] text-white shadow-xs'
              : 'text-[#39473A] hover:bg-[#F4F3E8]'
          }`}
        >
          <span>📈</span>
          <span>{t('mandi.tabTrends') || 'Historical Price Trends'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('compare')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'compare'
              ? 'bg-[#245A3A] text-white shadow-xs'
              : 'text-[#39473A] hover:bg-[#F4F3E8]'
          }`}
        >
          <span>⚖️</span>
          <span>{t('mandi.tabCompare') || 'Compare Mandis'}</span>
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'rates' && <MandiPriceTable initialData={initialData} isTab={true} />}
      {activeTab === 'trends' && <PriceTrendsChart />}
      {activeTab === 'compare' && <MandiCompareSection />}
    </main>
  );
}

