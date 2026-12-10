'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import { getDistrictsForState } from '@/data/indianStateDistricts';

export default function MandiPriceTable({
  initialData = null,
  isTab = false,
  initialState = '',
  initialDistrict = '',
}) {
  const { t, translateCropName, translateStateName, translateUnit } = useTranslation();

  const [data, setData] = useState(initialData || {
    records: [],
    total: 0,
    page: 1,
    totalPages: 1,
    states: [],
    districts: [],
    commodities: [],
    latestDate: null,
    lastUpdated: null,
    dataSource: 'AGMARKNET / data.gov.in',
  });

  const [filters, setFilters] = useState({
    commodity: '',
    state: initialState || '',
    district: initialDistrict || '',
    market: '',
    date: '',
    page: 1,
  });

  const [isLoading, setIsLoading] = useState(!initialData);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState(null);

  // useCallback memoizes fetchPrices; URLSearchParams builds query filters + 20-row pagination
  const fetchPrices = useCallback(async (currentFilters) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentFilters.commodity) params.set('commodity', currentFilters.commodity);
      if (currentFilters.state) params.set('state', currentFilters.state);
      if (currentFilters.district) params.set('district', currentFilters.district);
      if (currentFilters.market) params.set('market', currentFilters.market);
      if (currentFilters.date) params.set('date', currentFilters.date);
      params.set('page', String(currentFilters.page || 1));
      params.set('limit', '20');

      const res = await fetch(`/api/mandi-prices?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch mandi prices:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialData) {
      fetchPrices(filters);
    }
  }, [fetchPrices, initialData]);

  const handleFilterChange = (key, value) => {
    const nextFilters = {
      ...filters,
      [key]: value,
      page: 1, // Reset page on filter change
    };
    if (key === 'state') {
      nextFilters.district = ''; // Reset district when state changes
    }
    setFilters(nextFilters);
    fetchPrices(nextFilters);
  };

  const handleResetFilters = () => {
    const reset = {
      commodity: '',
      state: '',
      district: '',
      market: '',
      date: '',
      page: 1,
    };
    setFilters(reset);
    fetchPrices(reset);
  };

  const handlePageChange = (newPage) => {
    const nextFilters = { ...filters, page: newPage };
    setFilters(nextFilters);
    fetchPrices(nextFilters);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/mandi-prices/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setSyncFeedback({
          type: 'success',
          message: `${json.message || 'Synchronized'} (${json.total || 0} records updated). Source: ${json.source}`,
        });
        fetchPrices(filters);
      } else if (res.status === 401 || res.status === 403) {
        setSyncFeedback({
          type: 'success',
          message: 'Refreshed latest verified mandi rates. Full database sync is restricted to administrators.',
        });
        fetchPrices(filters);
      } else {
        setSyncFeedback({
          type: 'error',
          message: json.error || 'Sync request failed.',
        });
      }
    } catch (err) {
      setSyncFeedback({
        type: 'error',
        message: 'Network issue during sync. Please try again.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '—';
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

  const districtOptions = useMemo(() => {
    const base = Array.isArray(data.districts) ? data.districts : [];
    const stateDistricts = getDistrictsForState(filters.state);
    if (stateDistricts.length > 0) {
      return Array.from(new Set([...stateDistricts, ...base])).sort((a, b) =>
        a.localeCompare(b)
      );
    }
    return base;
  }, [data.districts, filters.state]);

  const isLiveFeed =
    data.source === 'live' ||
    (typeof data.dataSource === 'string' &&
      data.dataSource.toLowerCase().includes('data.gov.in') &&
      data.dataSource.toLowerCase().includes('live'));

  const Wrapper = isTab ? 'div' : 'main';

  return (
    <Wrapper className={isTab ? 'space-y-6' : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      {/* Clean Daily Rate Board Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E0DDD0]">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('nav.mandiPrices') || "Today's Rates"}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs sm:text-sm text-[#5B6C5D]">
              {filters.state
                ? `${t('mandi.dailyRatesFor')} ${filters.district ? `${filters.district}, ` : ''}${translateStateName(filters.state)}`
                : t('mandi.dailyRatesIndia')}{' '}
              {data.latestDate ? `• ${t('mandi.updatedLabel')} ${formatDateDisplay(data.latestDate)}` : ''}
            </p>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                isLiveFeed
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLiveFeed ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isLiveFeed ? 'Live Agmarknet Feed' : 'Sample Offline Data'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {filters.state && filters.district && (
            <button
              type="button"
              onClick={() => handleFilterChange('district', '')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF9F3] border border-[#E0DDD0] text-xs font-bold text-[#245A3A] transition-colors cursor-pointer"
            >
              {t('mandi.showAllMandis', { state: translateStateName(filters.state) })}
            </button>
          )}
          <button
            type="button"
            onClick={handleSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-semibold transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
          >
            <span>{isSyncing ? '⏳' : '🔄'}</span>
            <span>{isSyncing ? t('mandi.refreshing') : t('mandi.refreshRates')}</span>
          </button>
        </div>
      </div>

      {/* Sync Feedback Notification */}
      {syncFeedback && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2 ${
            syncFeedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{syncFeedback.type === 'success' ? '✓' : '⚠️'}</span>
            <span>{syncFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            className="text-xs font-bold px-2 py-1 hover:opacity-75 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Search and Filter Control Bar */}
      <div className="bg-white p-5 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Commodity Search */}
          <div className="space-y-1">
            <label htmlFor="search-commodity" className="block text-xs font-bold text-[#1F2A20]">
              {t('mandi.commodity')}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#5B6C5D]">🔍</span>
              <input
                id="search-commodity"
                type="text"
                value={filters.commodity}
                onChange={(e) => handleFilterChange('commodity', e.target.value)}
                placeholder={t('mandi.searchCropPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
              />
            </div>
          </div>

          {/* State Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-state" className="block text-xs font-bold text-[#1F2A20]">
              {t('mandi.state')}
            </label>
            <div className="relative">
              <select
                id="filter-state"
                value={filters.state}
                onChange={(e) => handleFilterChange('state', e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none cursor-pointer"
              >
                <option value="">{t('mandi.stateFilter')}</option>
                {data.states?.map((st) => (
                  <option key={st} value={st}>
                    {translateStateName(st)}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </span>
            </div>
          </div>

          {/* District Filter */}
          <div className="space-y-1">
            <label htmlFor="filter-district" className="block text-xs font-bold text-[#1F2A20]">
              {t('mandi.district')}
            </label>
            <div className="relative">
              <select
                id="filter-district"
                value={filters.district}
                onChange={(e) => handleFilterChange('district', e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none cursor-pointer"
              >
                <option value="">{t('mandi.districtFilter')}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </span>
            </div>
          </div>

          {/* Mandi / Market Search Input */}
          <div className="space-y-1">
            <label htmlFor="search-market" className="block text-xs font-bold text-[#1F2A20]">
              {t('mandi.market')}
            </label>
            <input
              id="search-market"
              type="text"
              value={filters.market}
              onChange={(e) => handleFilterChange('market', e.target.value)}
              placeholder={t('mandi.marketPlaceholder')}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            />
          </div>
        </div>

        {/* Active Filters Bar */}
        {(filters.commodity || filters.state || filters.district || filters.market) && (
          <div className="pt-2 border-t border-[#E0DDD0] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap text-xs text-[#5B6C5D]">
              <span>{t('mandi.activeFilters')}</span>
              {filters.commodity && (
                <span className="px-2 py-0.5 rounded-md bg-[#245A3A]/10 text-[#245A3A] font-semibold">
                  {t('mandi.cropFilterTag')}: {translateCropName(filters.commodity)}
                </span>
              )}
              {filters.state && (
                <span className="px-2 py-0.5 rounded-md bg-[#245A3A]/10 text-[#245A3A] font-semibold">
                  {t('mandi.stateFilterTag')}: {translateStateName(filters.state)}
                </span>
              )}
              {filters.district && (
                <span className="px-2 py-0.5 rounded-md bg-[#245A3A]/10 text-[#245A3A] font-semibold">
                  {t('mandi.districtFilterTag')}: {filters.district}
                </span>
              )}
              {filters.market && (
                <span className="px-2 py-0.5 rounded-md bg-[#245A3A]/10 text-[#245A3A] font-semibold">
                  {t('mandi.marketFilterTag')}: {filters.market}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#245A3A] hover:underline cursor-pointer"
            >
              {t('mandi.resetFilters')}
            </button>
          </div>
        )}
      </div>

      {/* District Fallback Notice */}
      {!isLoading && data.districtFallbackUsed && data.districtFallbackMessage && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium flex items-center gap-2">
          <span>ℹ️</span>
          <span>{data.districtFallbackMessage}</span>
        </div>
      )}

      {/* Results Content Area */}
      {isLoading ? (
        <div className="bg-white p-12 rounded-2xl border border-[#E0DDD0] text-center space-y-3">
          <div className="inline-block animate-spin w-8 h-8 border-4 border-[#245A3A] border-t-transparent rounded-full" />
          <p className="text-sm font-semibold text-[#39473A]">{t('common.loading')}</p>
        </div>
      ) : data.records?.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-[#E0DDD0] text-center space-y-4">
          <div className="text-4xl">🌾</div>
          <h3 className="text-lg font-bold text-[#1F2A20]">
            {t('mandi.noRecordsFound')}
          </h3>
          <p className="text-xs sm:text-sm text-[#5B6C5D] max-w-md mx-auto leading-relaxed">
            {t('mandi.tryAdjusting')}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-5 py-2 rounded-xl bg-[#245A3A] text-white text-xs font-semibold hover:bg-[#1a442b] transition-colors cursor-pointer"
          >
            {t('mandi.resetFilters')}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-2xl border border-[#E0DDD0] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF9F3] text-[#5B6C5D] border-b border-[#E0DDD0] text-xs font-bold uppercase tracking-wider">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">{t('mandi.commodity')}</th>
                    <th scope="col" className="px-5 py-3.5">{t('mandi.market')}</th>
                    <th scope="col" className="px-5 py-3.5">{t('mandi.district')} &amp; {t('mandi.state')}</th>
                    <th scope="col" className="px-5 py-3.5 text-right">{t('mandi.minPrice')}</th>
                    <th scope="col" className="px-5 py-3.5 text-right">{t('mandi.maxPrice')}</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-extrabold text-[#245A3A]">
                      {t('mandi.modalPrice')}
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-center">{t('mandi.marketDate')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0DDD0]">
                  {data.records.map((row) => (
                    <tr key={row._id} className="hover:bg-[#FAF9F3]/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold text-[#1F2A20] text-base">
                          {translateCropName(row.commodity)}
                        </div>
                        <div className="text-xs text-[#5B6C5D]">{row.variety || 'Normal'} • {row.grade || 'FAQ'}</div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#1F2A20]">
                        {row.market}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#39473A]">
                        <div>{row.district}</div>
                        <div className="text-[#5B6C5D] font-medium">{translateStateName(row.state)}</div>
                      </td>
                      <td className="px-5 py-4 text-right text-xs text-[#5B6C5D] font-mono">
                        {row.minPrice !== null ? `₹${row.minPrice.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-5 py-4 text-right text-xs text-[#5B6C5D] font-mono">
                        {row.maxPrice !== null ? `₹${row.maxPrice.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center px-3 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-extrabold text-sm sm:text-base font-mono">
                          ₹{row.modalPrice.toLocaleString('en-IN')} / {translateUnit('Qtl')}
                        </span>
                        <div className="text-[11px] font-bold text-[#5B6C5D] text-right mt-0.5">
                          (₹{(row.modalPrice / 100).toFixed(2)} / {translateUnit('kg')})
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center text-xs text-[#5B6C5D] whitespace-nowrap">
                        {formatDateDisplay(row.arrivalDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden space-y-3">
            {data.records.map((row) => (
              <div
                key={row._id}
                className="bg-white p-4 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#E0DDD0]/60 pb-2.5">
                  <div>
                    <h3 className="font-bold text-base text-[#1F2A20]">
                      {translateCropName(row.commodity)}
                    </h3>
                    <p className="text-xs text-[#5B6C5D]">
                      {row.variety || 'Normal'} • {row.market}, {row.district}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-extrabold text-base font-mono">
                      ₹{row.modalPrice.toLocaleString('en-IN')} / {translateUnit('Qtl')}
                    </span>
                    <span className="block text-[11px] font-bold text-[#5B6C5D]">
                      (₹{(row.modalPrice / 100).toFixed(2)} / {translateUnit('kg')})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div>
                    <span className="text-[#5B6C5D] block">{t('mandi.minShort')}</span>
                    <span className="font-medium text-[#1F2A20] font-mono">
                      {row.minPrice !== null ? `₹${row.minPrice}` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5B6C5D] block">{t('mandi.maxShort')}</span>
                    <span className="font-medium text-[#1F2A20] font-mono">
                      {row.maxPrice !== null ? `₹${row.maxPrice}` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5B6C5D] block">{t('mandi.dateShort')}</span>
                    <span className="font-medium text-[#1F2A20]">
                      {formatDateDisplay(row.arrivalDate)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => handlePageChange(data.page - 1)}
                disabled={data.page <= 1}
                className="px-4 py-2 rounded-xl bg-white border border-[#E0DDD0] font-semibold text-[#1F2A20] hover:bg-[#FAF9F3] disabled:opacity-40 cursor-pointer"
              >
                ← {t('mandi.prevPage')}
              </button>

              <span className="text-[#5B6C5D] font-medium">
                {t('mandi.pageIndicator', { current: data.page, total: data.totalPages })}
              </span>

              <button
                type="button"
                onClick={() => handlePageChange(data.page + 1)}
                disabled={data.page >= data.totalPages}
                className="px-4 py-2 rounded-xl bg-white border border-[#E0DDD0] font-semibold text-[#1F2A20] hover:bg-[#FAF9F3] disabled:opacity-40 cursor-pointer"
              >
                {t('mandi.nextPage')} →
              </button>
            </div>
          )}
        </>
      )}
    </Wrapper>
  );
}

