'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';

export default function PricePredictionView({
  initialReadiness,
  user,
  defaultCrop = 'Wheat',
}) {
  const { t, translateCropName, translateUnit } = useTranslation();

  const [readiness] = useState(initialReadiness || null);
  const [selectedCrop, setSelectedCrop] = useState(defaultCrop);
  const [selectedMarket, setSelectedMarket] = useState('');
  const [availableMarkets, setAvailableMarkets] = useState([]);

  const [predictionResult, setPredictionResult] = useState(null);
  const [isLoadingPrediction, setIsLoadingPrediction] = useState(false);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // When selectedCrop changes, populate available markets
  useEffect(() => {
    if (!readiness?.commodities) return;
    const cropData = readiness.commodities.find(
      (c) => c.commodity.toLowerCase() === selectedCrop.toLowerCase()
    );
    if (cropData) {
      setAvailableMarkets(cropData.markets || []);
      if (cropData.markets && cropData.markets.length > 0) {
        setSelectedMarket(cropData.markets[0]);
      } else {
        setSelectedMarket('');
      }
    }
  }, [selectedCrop, readiness]);

  // Fetch prediction / outlook for selected crop & market
  useEffect(() => {
    async function checkPrediction() {
      if (!selectedCrop) return;
      setIsLoadingPrediction(true);
      try {
        const params = new URLSearchParams();
        params.set('commodity', selectedCrop);
        if (selectedMarket) params.set('market', selectedMarket);

        const res = await fetch(`/api/price-prediction/predict?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setPredictionResult(json);
        }
      } catch (err) {
        console.error('Error fetching prediction status:', err);
      } finally {
        setIsLoadingPrediction(false);
      }
    }
    checkPrediction();
  }, [selectedCrop, selectedMarket]);

  const commodities = readiness?.commodities || [];
  const rec = predictionResult?.recommendation;
  const forecast = predictionResult?.forecast;

  const formatDualRate = (price) => {
    if (typeof price !== 'number' || isNaN(price)) return { qtl: '—', kg: '—' };
    return {
      qtl: `₹${Math.round(price).toLocaleString('en-IN')}`,
      kg: `₹${(price / 100).toFixed(2)}`,
    };
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Crop/Mandi Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E0DDD0]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#245A3A]/10 text-xs font-semibold text-[#245A3A]">
            <span>🔮</span> {t('forecast.outlookBadge')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('nav.priceForecast') || 'Sell or Store?'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#39473A] mb-1">
              {t('mandi.crop') || 'Crop'}:
            </label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-bold text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
            >
              {commodities.map((c) => (
                <option key={c.commodity} value={c.commodity}>
                  {translateCropName(c.commodity)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#39473A] mb-1">
              {t('mandi.market') || 'Mandi'}:
            </label>
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="px-3 py-2 bg-white border border-[#D5D2C2] rounded-xl text-xs sm:text-sm font-bold text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
            >
              <option value="">{t('forecast.allMandis')}</option>
              {availableMarkets.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {isLoadingPrediction ? (
        <div className="bg-white rounded-2xl border border-[#E0DDD0] p-14 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#245A3A] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs sm:text-sm text-[#5B6C5D] font-semibold">
            {t('forecast.calculating', { crop: translateCropName(selectedCrop) })}
          </p>
        </div>
      ) : predictionResult?.canPredict ? (
        <div className="space-y-6">
          {/* 1. Prominent Sell Now vs. Store / Hold Decision Banner */}
          <div
            className={`p-6 rounded-2xl border-2 shadow-xs space-y-2 ${
              rec?.action === 'STORE_HOLD'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5 text-xl sm:text-2xl font-black">
                <span>{rec?.emoji || '🟢'}</span>
                <span>
                  {rec?.action === 'STORE_HOLD'
                    ? t('forecast.storeHoldLabel')
                    : t('forecast.sellNowGoodRate')}
                </span>
              </div>
              {predictionResult.isEarlyTrend && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/80 border border-amber-300 text-amber-900">
                  {t('forecast.earlyTrendOutlook', { count: predictionResult.observationCount })}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-medium leading-relaxed">
              {rec?.reason}
            </p>
          </div>

          {/* 2. Clean 7-Day, 15-Day, 30-Day Price Outlook Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: t('forecast.todaysRate'), price: predictionResult.currentPrice, tag: t('forecast.latestRecorded') },
              { title: t('forecast.outlook7d'), price: forecast?.predicted7d, tag: t('forecast.next1Week') },
              { title: t('forecast.outlook15d'), price: forecast?.predicted15d, tag: t('forecast.next2Weeks') },
              { title: t('forecast.outlook30d'), price: forecast?.predicted30d, tag: t('forecast.next1Month') },
            ].map((item) => {
              const formatted = formatDualRate(item.price);
              return (
                <div
                  key={item.title}
                  className="bg-white p-5 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-1.5"
                >
                  <span className="text-xs font-bold text-[#5B6C5D] block">{item.title}</span>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#245A3A] font-mono">
                    {formatted.qtl}
                    <span className="text-xs font-normal text-[#5B6C5D]"> / {translateUnit('Qtl')}</span>
                  </div>
                  <div className="text-xs font-bold text-[#39473A]">({formatted.kg} / {translateUnit('kg')})</div>
                  <span className="inline-block text-[10px] font-semibold text-[#5B6C5D] pt-1">
                    {item.tag}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 3. Collapsed Technical Model Details Accordion */}
          <div className="bg-white rounded-2xl border border-[#E0DDD0] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-bold text-[#245A3A] hover:bg-[#FAF9F3] transition-colors cursor-pointer"
            >
              <span>📊 {t('forecast.viewTechnicalDetails')}</span>
              <span>{showTechnicalDetails ? '▲' : '▼'}</span>
            </button>

            {showTechnicalDetails && (
              <div className="p-5 border-t border-[#E0DDD0] bg-[#FAF9F3] space-y-4 text-xs text-[#39473A]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t('forecast.evaluatedOn', { count: predictionResult.observationCount })}
                  </span>
                  <span className="font-mono text-[11px] text-[#5B6C5D]">
                    {predictionResult.evaluation?.splitBreakdown ||
                      `${predictionResult.trainSize} Train / ${predictionResult.testSize} Test`}
                  </span>
                </div>

                {predictionResult.evaluation?.modelsCompared && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {predictionResult.evaluation.modelsCompared.map((m) => (
                      <div key={m.model} className="p-3 bg-white rounded-xl border border-[#E0DDD0] space-y-1">
                        <strong className="text-[#1F2A20] block">{m.model}</strong>
                        <p className="text-[11px] text-[#5B6C5D]">{m.description}</p>
                        <div className="flex gap-4 pt-1 font-mono text-[11px]">
                          <span>MAE: <strong>₹{m.MAE}</strong></span>
                          <span>RMSE: <strong>₹{m.RMSE}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {predictionResult.limitations && (
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-[#5B6C5D]">
                    {predictionResult.limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Insufficient Data (< 7 days) — Clean Farmer View */
        <div className="space-y-5">
          <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-base font-bold text-amber-950">
                <span>⏳</span>
                <span>
                  {t('forecast.collectingPrices', {
                    count: predictionResult?.observationCount || 1,
                    threshold: predictionResult?.requiredThreshold || 14,
                  })}
                </span>
              </div>
              <Link
                href="/nearby-mandis"
                className="px-4 py-2 rounded-xl bg-[#245A3A] text-white text-xs font-bold hover:bg-[#1a442b]"
              >
                {t('forecast.checkBestMandi')}
              </Link>
            </div>
            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
              We need at least 7 daily bulletins for an Early Trend Outlook (and 14 days for a full forecast) so we never show guessed numbers.
            </p>
          </div>

          {predictionResult?.historicalSnapshot && (
            <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-[#5B6C5D] uppercase tracking-wider block">
                  Latest Recorded Rate • {predictionResult.historicalSnapshot.market} ({predictionResult.historicalSnapshot.state})
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#245A3A] font-mono mt-1">
                  ₹{Math.round(predictionResult.historicalSnapshot.modalPrice).toLocaleString('en-IN')}{' '}
                  <span className="text-sm font-normal text-[#5B6C5D]">/ Quintal</span>
                </div>
                <span className="text-xs font-bold text-[#39473A]">
                  (₹{(predictionResult.historicalSnapshot.modalPrice / 100).toFixed(2)} / kg)
                </span>
              </div>
              <div className="text-xs text-[#5B6C5D]">
                Arrival Date: <strong>{predictionResult.historicalSnapshot.arrivalDate}</strong>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
