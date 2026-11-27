'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useTranslation } from '@/i18n/LanguageContext';

export default function MandiCompareSection({ defaultCommodity = 'Wheat' }) {
  const { t } = useTranslation();

  const [commodity, setCommodity] = useState(defaultCommodity);
  const [commoditiesList, setCommoditiesList] = useState([]);
  const [availableMarkets, setAvailableMarkets] = useState([]);
  const [selectedMarkets, setSelectedMarkets] = useState([]);

  const [comparisonData, setComparisonData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load available commodities on mount
  useEffect(() => {
    async function loadMeta() {
      try {
        const res = await fetch('/api/mandi-prices?limit=1');
        if (res.ok) {
          const json = await res.json();
          if (json.commodities?.length > 0) {
            setCommoditiesList(json.commodities);
            if (!json.commodities.includes(commodity)) {
              setCommodity(json.commodities[0]);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load commodities meta:', err);
      }
    }
    loadMeta();
  }, []);

  // When commodity changes, load available markets for this crop
  useEffect(() => {
    async function loadMarketsForCrop() {
      if (!commodity) return;
      try {
        const res = await fetch(`/api/mandi-prices?commodity=${encodeURIComponent(commodity)}&limit=100`);
        if (res.ok) {
          const json = await res.json();
          const markets = Array.from(new Set(json.records.map((r) => r.market))).filter(Boolean).sort();
          setAvailableMarkets(markets);
          // Auto-select first 2-3 markets by default
          if (markets.length >= 2) {
            setSelectedMarkets(markets.slice(0, 3));
          } else {
            setSelectedMarkets(markets);
          }
        }
      } catch (err) {
        console.error('Failed to load markets for commodity:', err);
      }
    }
    loadMarketsForCrop();
  }, [commodity]);

  // Execute comparison API
  const runComparison = useCallback(async () => {
    if (!commodity || selectedMarkets.length < 2) return;
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('commodity', commodity);
      params.set('markets', selectedMarkets.join(','));

      const res = await fetch(`/api/mandi-prices/compare?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to compare mandis');
      }
      setComparisonData(json);
    } catch (err) {
      console.error('Comparison error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [commodity, selectedMarkets]);

  // Run comparison whenever selected markets change
  useEffect(() => {
    if (selectedMarkets.length >= 2) {
      runComparison();
    }
  }, [runComparison, selectedMarkets.length]);

  const toggleMarket = (marketName) => {
    if (selectedMarkets.includes(marketName)) {
      if (selectedMarkets.length <= 2) return; // Keep at least 2
      setSelectedMarkets(selectedMarkets.filter((m) => m !== marketName));
    } else {
      if (selectedMarkets.length >= 4) return; // Limit to 4
      setSelectedMarkets([...selectedMarkets, marketName]);
    }
  };

  const chartData = comparisonData?.chartData || [];
  const insights = comparisonData?.insights;

  return (
    <div className="bg-white rounded-2xl border border-[#E0DDD0] p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E0DDD0]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D9A441]/15 text-xs font-semibold text-[#8B6514] mb-1">
            <span>⚖️</span> {t('compare.badge') || 'Market Arbitrage'}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1F2A20]">
            {t('compare.title') || 'Compare Mandi Rates'}
          </h2>
          {comparisonData?.comparisonDate && (
            <p className="text-[11px] font-semibold text-[#245A3A] mt-1">
              Target Date: {comparisonData.comparisonDate} • Unit: ₹/Quintal
            </p>
          )}
        </div>

        {/* Commodity Selector */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <label className="text-xs font-semibold text-[#39473A]">
            {t('mandi.crop') || 'Crop'}:
          </label>
          <select
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className="px-3 py-1.5 bg-[#F4F3E8] border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-bold text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
          >
            {commoditiesList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Market Selector Chips */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#39473A] uppercase tracking-wider">
            {t('compare.selectMandis') || 'Select 2 to 4 Mandis to Compare'}:
          </label>
          <span className="text-xs font-semibold text-[#5B6C5D]">
            {selectedMarkets.length}/4 {t('compare.selected') || 'selected'}
          </span>
        </div>

        {availableMarkets.length === 0 ? (
          <p className="text-xs text-[#5B6C5D] italic">
            {t('compare.noMarketsForCrop') || 'No mandis recorded for this crop in the current dataset.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availableMarkets.map((m) => {
              const isSelected = selectedMarkets.includes(m);
              const disabled = !isSelected && selectedMarkets.length >= 4;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMarket(m)}
                  disabled={disabled}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#245A3A] text-white shadow-xs'
                      : disabled
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                      : 'bg-[#F4F3E8] text-[#39473A] hover:bg-[#EAE7D8] border border-[#E0DDD0]'
                  }`}
                >
                  {isSelected ? '✓ ' : '+ '}
                  {m}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Warnings & Alerts */}
      {comparisonData?.dateMismatch && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <span>⚠️</span>
          <span>
            {t('compare.dateMismatchNote') ||
              'Notice: Some mandis reported on different market dates. The latest available record for each market is displayed and labeled below.'}
          </span>
        </div>
      )}

      {comparisonData?.unitMismatch && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <span>⚠️</span>
          <span>
            {t('compare.unitMismatchNote') ||
              'Notice: Price units differ across mandis. Rates are normalized or clearly annotated.'}
          </span>
        </div>
      )}

      {/* Main Content Area */}
      {selectedMarkets.length < 2 ? (
        <div className="p-8 text-center bg-[#F4F3E8]/50 rounded-xl border border-dashed border-[#D5D2C2] text-xs text-[#5B6C5D]">
          {t('compare.selectAtLeastTwo') || 'Please select at least 2 mandis above to compare market prices.'}
        </div>
      ) : isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center space-y-2">
          <svg className="animate-spin w-8 h-8 text-[#245A3A]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          <p className="text-xs text-[#5B6C5D] font-medium">
            {t('compare.comparing') || 'Calculating price spreads and rate comparisons...'}
          </p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 text-center">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Recharts Comparative Bar Chart */}
          {chartData.length > 0 && (
            <div className="w-full h-64 sm:h-72 pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0DDD0" vertical={false} />
                  <XAxis
                    dataKey="market"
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
                      if (!d.hasData) {
                        return (
                          <div className="bg-[#1F2A20] text-white p-3 rounded-xl text-xs">
                            <p className="font-bold">{d.market}</p>
                            <p className="text-red-300">No report available</p>
                          </div>
                        );
                      }
                      return (
                        <div className="bg-[#1F2A20] text-white p-3 rounded-xl shadow-lg text-xs space-y-1">
                          <p className="font-bold text-[#D9A441]">{d.market} ({d.state})</p>
                          <p className="text-gray-300">Date: {d.arrivalDate}</p>
                          <p className="text-emerald-300 font-bold text-sm">
                            Modal: ₹{d.modalPrice} / Quintal
                          </p>
                          <p className="text-[11px] text-gray-300">
                            Range: ₹{d.minPrice ?? '—'} - ₹{d.maxPrice ?? '—'}
                          </p>
                          {d.diffVsLowest > 0 && (
                            <p className="text-amber-300 font-semibold text-[11px]">
                              +₹{d.diffVsLowest} vs lowest mandi
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="modalPrice" radius={[8, 8, 0, 0]} name="Modal Price">
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isHighest ? '#245A3A' : entry.isLowest ? '#8B9B88' : '#4F7D45'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Compact Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E0DDD0]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F4F3E8] text-[#1F2A20] border-b border-[#E0DDD0] font-bold">
                <tr>
                  <th className="py-3 px-4">{t('mandi.market') || 'Mandi / Market'}</th>
                  <th className="py-3 px-4">{t('mandi.location') || 'State & District'}</th>
                  <th className="py-3 px-4">{t('mandi.modalPrice') || 'Modal Rate'}</th>
                  <th className="py-3 px-4">{t('mandi.range') || 'Min - Max'}</th>
                  <th className="py-3 px-4">{t('compare.diffVsLowest') || 'Diff vs Lowest'}</th>
                  <th className="py-3 px-4">{t('mandi.date') || 'Reporting Date'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0DDD0] bg-white">
                {chartData.map((row) => (
                  <tr key={row.market} className="hover:bg-[#F4F3E8]/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-[#1F2A20]">
                      <div className="flex items-center gap-1.5">
                        <span>{row.market}</span>
                        {row.isHighest && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                            ★ {t('compare.highest') || 'Highest'}
                          </span>
                        )}
                        {row.isLowest && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-gray-100 text-gray-700">
                            {t('compare.lowest') || 'Lowest'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#5B6C5D]">
                      {row.district ? `${row.district}, ${row.state}` : '—'}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#245A3A]">
                      {row.modalPrice !== null ? `₹${row.modalPrice}` : '—'}{' '}
                      <span className="text-[11px] font-normal text-[#5B6C5D]">
                        {row.priceUnit || '₹/Quintal'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#39473A]">
                      {row.minPrice !== null && row.maxPrice !== null
                        ? `₹${row.minPrice} - ₹${row.maxPrice}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4">
                      {row.isEligibleForRanking ? (
                        row.diffVsLowest !== undefined && row.diffVsLowest > 0 ? (
                          <span className="text-emerald-700 font-bold">
                            +₹{row.diffVsLowest}
                          </span>
                        ) : row.diffVsLowest === 0 ? (
                          <span className="text-gray-500 font-medium">Base (Lowest)</span>
                        ) : (
                          '—'
                        )
                      ) : (
                        <span className="text-[11px] text-amber-800 font-medium italic">
                          Excluded from rank
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#5B6C5D]">
                      <div className="flex flex-col gap-0.5">
                        <span>{row.arrivalDate || '—'}</span>
                        {!row.isEligibleForRanking && row.ineligibilityReason && (
                          <span className="text-[10px] font-bold text-amber-700">
                            ({row.ineligibilityReason})
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Farmer-Friendly Comparative Insights */}
          {insights && (
            <div className="p-4 bg-[#F4F3E8] rounded-xl border border-[#E0DDD0] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#245A3A] uppercase tracking-wider">
                <span>💡</span>
                <span>{t('compare.insightSummary') || 'Comparative Insight'}</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#1F2A20] leading-relaxed">
                {insights.summaryText}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B6C5D] pt-1 border-t border-[#E0DDD0]/80">
                <span>
                  <strong>{t('compare.spread') || 'Price Spread'}:</strong> ₹{insights.spread} / Quintal (+{insights.spreadPct}%)
                </span>
                <span>
                  <strong>{t('compare.avgRate') || 'Average Across Compared Mandis'}:</strong> ₹{insights.avgPrice} / Quintal
                </span>
              </div>
              <p className="text-[10px] text-[#5B6C5D] italic pt-1">
                * {insights.disclaimer}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

