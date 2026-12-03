'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useTranslation } from '@/i18n/LanguageContext';

export default function PriceTrendsChart({
  defaultCommodity = 'Wheat',
  defaultState = 'Punjab',
  defaultDistrict = '',
}) {
  const { t, translateCropName, translateStateName, translateUnit } = useTranslation();

  // Cascading Filter States (defaulted to farmer's FarmProfile or URL query params)
  const [commodity, setCommodity] = useState(defaultCommodity);
  const [state, setState] = useState(defaultState);
  const [district, setDistrict] = useState(defaultDistrict);
  const [market, setMarket] = useState('');
  const [variety, setVariety] = useState('');
  const [range, setRange] = useState('30d');

  const [trendsData, setTrendsData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commoditiesList, setCommoditiesList] = useState([]);

  // Sync URL query params if navigated from Crop Suggestions / other pages
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const qCrop = sp.get('commodity');
      const qState = sp.get('state');
      const qDistrict = sp.get('district');
      if (qCrop) setCommodity(qCrop);
      if (qState) setState(qState);
      if (qDistrict) setDistrict(qDistrict);
    }
  }, []);

  // Live Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState(null);

  // Fetch initial commodities list for the primary crop dropdown
  useEffect(() => {
    async function loadMeta() {
      try {
        const res = await fetch('/api/mandi-prices?limit=1');
        if (res.ok) {
          const json = await res.json();
          if (json.commodities?.length > 0) {
            setCommoditiesList(json.commodities);
            if (!json.commodities.includes(commodity)) {
              setCommodity(json.commodities.includes('Wheat') ? 'Wheat' : json.commodities[0]);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load commodities meta:', err);
      }
    }
    loadMeta();
  }, []);

  // Fetch historical trends with current cascading filters
  const fetchTrends = useCallback(async () => {
    if (!commodity) return;
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('commodity', commodity);
      if (state) params.set('state', state);
      if (district) params.set('district', district);
      if (market) params.set('market', market);
      if (variety) params.set('variety', variety);
      if (range) params.set('range', range);

      const res = await fetch(`/api/mandi-prices/trends?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to fetch trends');
      }
      const json = await res.json();
      setTrendsData(json);

      // Keep state in sync if backend defaulted it
      if (json.selectedState && json.selectedState !== state) {
        setState(json.selectedState);
      }
    } catch (err) {
      console.error('Error fetching trends:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [commodity, state, district, market, variety, range]);

  useEffect(() => {
    fetchTrends();
  }, [fetchTrends]);

  // Handle Manual Live Sync with data.gov.in
  const handleLiveSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/mandi-prices/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setSyncFeedback({
          type: 'success',
          message: `Synchronized live prices (${json.upsertedCount || json.total || 0} updated). Source: ${json.source || 'data.gov.in'}`,
        });
        fetchTrends();
      } else if (res.status === 401 || res.status === 403) {
        setSyncFeedback({
          type: 'success',
          message: 'Refreshed latest verified trend rates. Full database sync is restricted to administrators.',
        });
        fetchTrends();
      } else {
        setSyncFeedback({
          type: 'error',
          message: json.error || 'Sync request failed.',
        });
      }
    } catch {
      setSyncFeedback({
        type: 'error',
        message: 'Network issue during sync. Please try again.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Helper date formatter
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Helper to format market and state cleanly without duplicating state name (e.g. "All Mandis (Bihar)")
  const formatMarketLocation = (marketName, stateName) => {
    if (!marketName) return stateName || '';
    if (
      marketName.startsWith('All Mandis') ||
      (stateName && marketName.toLowerCase().includes(stateName.toLowerCase()))
    ) {
      return marketName;
    }
    return stateName ? `${marketName} (${stateName})` : marketName;
  };

  const points = trendsData?.points || [];
  const insights = trendsData?.insights;
  const hasSufficientData = trendsData?.hasSufficientData;

  return (
    <div className="bg-white rounded-2xl border border-[#E0DDD0] p-6 shadow-xs space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E0DDD0]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#245A3A]/10 text-xs font-semibold text-[#245A3A] mb-1">
            <span>📈</span> {t('trends.badge') || 'Historical Analytics'}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1F2A20]">
            {t('nav.priceTrends') || 'Past Price Graph'}
          </h2>
        </div>

        {/* Action Controls: Live Sync & Timeframe Range */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Manual Live Sync Button */}
          <button
            type="button"
            onClick={handleLiveSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#245A3A] border border-emerald-300 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            title="Fetch latest verified market prices from official data.gov.in Agmarknet API"
          >
            <span className={isSyncing ? 'animate-spin' : ''}>🔄</span>
            <span>{isSyncing ? t('trends.syncing') : t('trends.syncLatest')}</span>
          </button>

          {/* Timeframe Range Selector */}
          <div className="flex items-center gap-1 p-1 bg-[#F4F3E8] rounded-xl border border-[#E0DDD0]">
            {[
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '3m', label: '3M' },
              { id: 'all', label: t('trends.rangeAll') || 'All Available' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  range === r.id
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'text-[#39473A] hover:bg-white/60'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sync Feedback Alert */}
      {syncFeedback && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center justify-between ${
            syncFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          <span>{syncFeedback.message}</span>
          <button type="button" onClick={() => setSyncFeedback(null)} className="font-bold ml-2">✕</button>
        </div>
      )}

      {/* Cascading Filter Bar: Crop -> State -> District -> Mandi -> Variety */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#F4F3E8]/60 p-4 rounded-xl border border-[#E0DDD0]">
        {/* 1. Commodity / Crop */}
        <div>
          <label className="block text-[11px] font-bold text-[#39473A] uppercase tracking-wider mb-1">
            1. {t('mandi.crop') || 'Commodity / Crop'}
          </label>
          <select
            value={commodity}
            onChange={(e) => {
              setCommodity(e.target.value);
              setDistrict('');
              setMarket('');
              setVariety('');
            }}
            className="w-full px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            {commoditiesList.map((c) => (
              <option key={c} value={c}>
                {translateCropName(c)}
              </option>
            ))}
          </select>
        </div>

        {/* 2. State (Defaulted, no "All States") */}
        <div>
          <label className="block text-[11px] font-bold text-[#39473A] uppercase tracking-wider mb-1">
            2. {t('mandi.state') || 'State'}
          </label>
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setDistrict('');
              setMarket('');
              setVariety('');
            }}
            className="w-full px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            {(trendsData?.availableStates || ['Punjab']).map((s) => (
              <option key={s} value={s}>
                {translateStateName(s)}
              </option>
            ))}
          </select>
        </div>

        {/* 3. District */}
        <div>
          <label className="block text-[11px] font-bold text-[#39473A] uppercase tracking-wider mb-1">
            3. {t('mandi.district') || 'District'}
          </label>
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setMarket('');
              setVariety('');
            }}
            className="w-full px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            <option value="">{t('trends.allDistricts')} ({translateStateName(state)})</option>
            {(trendsData?.availableDistricts || []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Mandi / Market */}
        <div>
          <label className="block text-[11px] font-bold text-[#39473A] uppercase tracking-wider mb-1">
            4. {t('mandi.market') || 'Mandi / Market'}
          </label>
          <select
            value={market}
            onChange={(e) => {
              setMarket(e.target.value);
              setVariety('');
            }}
            className="w-full px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            <option value="">{t('trends.allMandis')} ({district || translateStateName(state)})</option>
            {(trendsData?.availableMarkets || []).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* 5. Variety */}
        <div>
          <label className="block text-[11px] font-bold text-[#39473A] uppercase tracking-wider mb-1">
            5. {t('mandi.variety') || 'Variety'}
          </label>
          <select
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            <option value="">{t('trends.allVarieties')}</option>
            {(trendsData?.availableVarieties || []).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <svg className="animate-spin w-8 h-8 text-[#245A3A]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          <p className="text-xs sm:text-sm text-[#5B6C5D] font-medium">
            {t('trends.loading') || 'Loading historical observations...'}
          </p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center space-y-2">
          <p className="text-sm font-bold text-red-800">⚠️ {error}</p>
          <button
            type="button"
            onClick={fetchTrends}
            className="px-4 py-1.5 bg-red-800 text-white text-xs font-semibold rounded-lg hover:bg-red-900 cursor-pointer"
          >
            {t('common.retry') || 'Retry'}
          </button>
        </div>
      ) : points.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <span className="text-3xl">🌾</span>
          <p className="text-sm font-semibold text-[#1F2A20]">
            {t('trends.noData') || 'No historical records found for this selection.'}
          </p>
          <p className="text-xs text-[#5B6C5D]">
            {t('trends.tryDifferent') || 'Try selecting another commodity or resetting your market filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Data Limitation Notice when < 2 dates exist */}
          {!hasSufficientData && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <span>ℹ️</span>
                <span>{t('trends.insufficientDataTitle') || 'Single Observation Available — No Trend Interpolation'}</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                {trendsData?.dataLimitations ||
                  'Only 1 historical observation date is recorded in the official APMC bulletin for this selection. KrishiMitra maintains agronomic integrity and does not invent missing daily points.'}
              </p>

              {/* Single observation highlight card with dual units */}
              {points.length === 1 && (
                <div className="mt-3 bg-white/80 p-3.5 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="text-amber-800 font-semibold block">{t('trends.recordedDate') || 'Recorded Arrival Date'}:</span>
                    <span className="font-bold text-amber-950">{formatDateDisplay(points[0].date)}</span>
                  </div>
                  <div>
                    <span className="text-amber-800 font-semibold block">{t('mandi.market') || 'Market'}:</span>
                    <span className="font-bold text-amber-950">{formatMarketLocation(points[0].market, points[0].state)}</span>
                  </div>
                  <div>
                    <span className="text-amber-800 font-semibold block">{t('mandi.modalPrice') || 'Modal Rate'}:</span>
                    <span className="font-extrabold text-[#245A3A] text-sm sm:text-base">
                      ₹{points[0].modalPrice} / Quintal
                    </span>
                    <span className="block text-[11px] font-bold text-[#5B6C5D]">
                      (₹{points[0].pricePerKg} / kg)
                    </span>
                  </div>
                  <div>
                    <span className="text-amber-800 font-semibold block">{t('mandi.range') || 'Min - Max Range'}:</span>
                    <span className="font-medium text-amber-950 block">
                      ₹{points[0].minPrice ?? '—'} - ₹{points[0].maxPrice ?? '—'} / Q
                    </span>
                    {points[0].minPricePerKg && points[0].maxPricePerKg && (
                      <span className="text-[11px] text-[#5B6C5D]">
                        (₹{points[0].minPricePerKg} - ₹{points[0].maxPricePerKg} / kg)
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recharts Clean Daily Trend Line Chart */}
          {hasSufficientData && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5B6C5D] px-1">
                <span className="font-medium">
                  {t('trends.plotting')}{' '}
                  <strong className="text-[#1F2A20]">
                    {market || `${t('trends.allMandis')} (${translateStateName(state)})`}
                  </strong>{' '}
                  • {translateCropName(commodity)}
                </span>
                <span>
                  {t('trends.unitsLabel')}{' '}
                  <strong className="text-[#245A3A]">₹ / {translateUnit('Quintal')}</strong> (1 {translateUnit('Qtl')} = 100 {translateUnit('kg')})
                </span>
              </div>

              <div className="w-full h-72 sm:h-84 pt-2 bg-[#FAF9F5] rounded-xl border border-[#E0DDD0]/60 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={points} margin={{ top: 15, right: 25, left: 10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0DDD0" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatDateDisplay}
                      stroke="#5B6C5D"
                      fontSize={11}
                      tickLine={false}
                      axisLine={{ stroke: '#E0DDD0' }}
                    />
                    <YAxis
                      stroke="#5B6C5D"
                      fontSize={11}
                      tickLine={false}
                      axisLine={{ stroke: '#E0DDD0' }}
                      tickFormatter={(val) => `₹${val}`}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#1F2A20] text-white p-3.5 rounded-xl shadow-xl text-xs space-y-1.5 border border-white/10 max-w-xs">
                            <div className="flex items-center justify-between border-b border-white/10 pb-1">
                              <span className="font-bold text-[#D9A441]">{formatDateDisplay(d.date)}</span>
                              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded text-white">{d.variety}</span>
                            </div>
                            <p className="font-semibold text-gray-200">{formatMarketLocation(d.market, d.state)}</p>
                            <div className="pt-0.5">
                              <span className="text-[10px] text-gray-400 uppercase tracking-wider block">
                                {t('trends.modalPriceLabel')}
                              </span>
                              <div className="text-emerald-300 font-extrabold text-base">
                                ₹{d.modalPrice} / {translateUnit('Quintal')}
                              </div>
                              <div className="text-[11px] font-bold text-[#D9A441]">
                                (₹{d.pricePerKg} / {translateUnit('kg')})
                              </div>
                            </div>
                            {d.minPrice !== null && d.maxPrice !== null && (
                              <div className="text-[11px] text-gray-300 border-t border-white/10 pt-1">
                                {t('trends.rangeShort')} ₹{d.minPrice} - ₹{d.maxPrice} / {translateUnit('Qtl')}
                                <span className="block text-[10px] text-gray-400">
                                  (₹{d.minPricePerKg} - ₹{d.maxPricePerKg} / {translateUnit('kg')})
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="modalPrice"
                      stroke="#245A3A"
                      strokeWidth={3}
                      dot={{ fill: '#D9A441', r: 4.5, strokeWidth: 2, stroke: '#FFFFFF' }}
                      activeDot={{ r: 7, fill: '#245A3A', stroke: '#D9A441', strokeWidth: 2.5 }}
                      name="Modal Price (₹/Quintal)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Clean 1-Line Farmer Summary */}
          {insights && (
            <div className="p-4 rounded-xl bg-[#FAF9F5] border border-[#E0DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
              <p className="font-semibold text-[#1F2A20]">
                {insights.distinctDatesCount <= 1 ? (
                  <>
                    {t('trends.latestRatePrefix')} <strong>{translateCropName(commodity)}</strong>{' '}
                    ({market || district || translateStateName(state)}):{' '}
                    <span className="text-[#245A3A] font-extrabold">
                      ₹{insights.latest.price}/{translateUnit('Qtl')} (₹{insights.latest.pricePerKg}/{translateUnit('kg')})
                    </span>{' '}
                    — {formatDateDisplay(insights.latest.date)}.
                  </>
                ) : (
                  <>
                    {t('trends.overPeriodIn')} <strong>{market || district || translateStateName(state)}</strong>,{' '}
                    <strong>{translateCropName(commodity)}</strong>{' '}
                    {insights.changeAmount > 0 ? (
                      <span className="text-emerald-700 font-extrabold">
                        {t('trends.roseBy')} ₹{insights.changeAmount}/{translateUnit('Qtl')} (+{insights.changePct}%)
                      </span>
                    ) : insights.changeAmount < 0 ? (
                      <span className="text-red-700 font-extrabold">
                        {t('trends.fellBy')} ₹{Math.abs(insights.changeAmount)}/{translateUnit('Qtl')} ({insights.changePct}%)
                      </span>
                    ) : (
                      <span className="text-[#245A3A] font-extrabold">{t('trends.stayedSteady')}</span>
                    )}{' '}
                    — {t('trends.latestRateWord')}{' '}
                    <span className="font-bold text-[#245A3A]">
                      ₹{insights.latest.price}/{translateUnit('Qtl')} (₹{insights.latest.pricePerKg}/{translateUnit('kg')})
                    </span>.
                  </>
                )}
              </p>
              <span className="text-[11px] text-[#5B6C5D] shrink-0">
                {formatDateDisplay(insights.timeframeStart)} → {formatDateDisplay(insights.timeframeEnd)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
