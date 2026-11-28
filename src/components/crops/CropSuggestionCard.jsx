'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import { speakInLanguage, stopSpeech, localizeCropForSpeech } from '@/lib/speech';

const CROP_VISUALS = {
  wheat: {
    emoji: '🌾',
    gradient: 'from-amber-100 via-yellow-50 to-emerald-50',
    accent: 'text-amber-800',
    ring: 'border-amber-200',
    pattern: 'bg-amber-500/10',
  },
  paddy: {
    emoji: '🌾',
    gradient: 'from-emerald-100 via-green-50 to-teal-50',
    accent: 'text-emerald-800',
    ring: 'border-emerald-200',
    pattern: 'bg-emerald-500/10',
  },
  mustard: {
    emoji: '🌼',
    gradient: 'from-yellow-100 via-amber-50 to-lime-50',
    accent: 'text-yellow-800',
    ring: 'border-yellow-200',
    pattern: 'bg-yellow-500/10',
  },
  cotton: {
    emoji: '☁️',
    gradient: 'from-stone-100 via-slate-50 to-emerald-50',
    accent: 'text-slate-800',
    ring: 'border-slate-200',
    pattern: 'bg-slate-500/10',
  },
  gram: {
    emoji: '🫘',
    gradient: 'from-orange-100 via-amber-50 to-stone-50',
    accent: 'text-orange-800',
    ring: 'border-orange-200',
    pattern: 'bg-orange-500/10',
  },
  potato: {
    emoji: '🥔',
    gradient: 'from-amber-100 via-orange-50 to-stone-50',
    accent: 'text-amber-900',
    ring: 'border-amber-200',
    pattern: 'bg-amber-600/10',
  },
  maize: {
    emoji: '🌽',
    gradient: 'from-yellow-100 via-amber-50 to-green-50',
    accent: 'text-amber-800',
    ring: 'border-yellow-200',
    pattern: 'bg-yellow-500/10',
  },
  soybean: {
    emoji: '🫛',
    gradient: 'from-lime-100 via-emerald-50 to-stone-50',
    accent: 'text-lime-900',
    ring: 'border-lime-200',
    pattern: 'bg-lime-500/10',
  },
  tomato: {
    emoji: '🍅',
    gradient: 'from-red-100 via-rose-50 to-amber-50',
    accent: 'text-red-800',
    ring: 'border-red-200',
    pattern: 'bg-red-500/10',
  },
  onion: {
    emoji: '🧅',
    gradient: 'from-purple-100 via-pink-50 to-amber-50',
    accent: 'text-purple-900',
    ring: 'border-purple-200',
    pattern: 'bg-purple-500/10',
  },
  sugarcane: {
    emoji: '🎋',
    gradient: 'from-green-100 via-emerald-50 to-lime-50',
    accent: 'text-green-900',
    ring: 'border-green-200',
    pattern: 'bg-green-500/10',
  },
};

function getCropVisual(cropId, cropName) {
  const key = (cropId || cropName || '').toLowerCase();
  return (
    CROP_VISUALS[key] || {
      emoji: '🌱',
      gradient: 'from-emerald-100 via-stone-50 to-amber-50',
      accent: 'text-[#245A3A]',
      ring: 'border-[#E0DDD0]',
      pattern: 'bg-[#245A3A]/10',
    }
  );
}

export default function CropSuggestionCard({ crop, farmSummary }) {
  const { t, language, translateCropName, translateStateName, translateUnit } = useTranslation();
  const [showDetails, setShowDetails] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const visual = getCropVisual(crop.id, crop.name);

  // Localized crop name
  const localName =
    language === 'hi' && crop.hindiName
      ? crop.hindiName
      : language === 'pa' && crop.punjabiName
      ? crop.punjabiName
      : translateCropName(crop.name);

  const secondaryName = language === 'en' ? null : crop.name;

  // Differentiated ranking badge styling
  const getRankingBadgeStyle = (type) => {
    switch (type) {
      case 'BEST_CHOICE':
        return {
          bg: 'bg-[#245A3A] text-white border-[#245A3A] shadow-xs',
          icon: '🏆',
          text: t('crops.badgeBestChoice') || '#1 Best Choice (Low Risk)',
        };
      case 'HIGH_PROFIT_VOLATILE':
        return {
          bg: 'bg-amber-100 text-amber-950 border-amber-300',
          icon: '📈',
          text: t('crops.badgeHighProfitVolatile') || 'High Profit / Price Volatile',
        };
      case 'LOW_WATER_ENRICHER':
        return {
          bg: 'bg-sky-100 text-sky-950 border-sky-300',
          icon: '💧',
          text: t('crops.badgeLowWaterEnricher') || 'Low Water / Soil Enricher',
        };
      case 'MSP_STABLE':
        return {
          bg: 'bg-emerald-100 text-emerald-950 border-emerald-300',
          icon: '🛡️',
          text: t('crops.badgeMspStable') || 'MSP Supported / Stable',
        };
      default:
        return {
          bg: 'bg-stone-100 text-stone-800 border-stone-300',
          icon: '✓',
          text: t('crops.badgeSuitable') || 'Suitable for Your Farm',
        };
    }
  };

  const badge = getRankingBadgeStyle(crop.rankingBadge?.type);
  const market = crop.marketData || {};
  const earnings = crop.estimatedEarnings || {};

  // Water need visual droplets
  const waterCategory =
    crop.waterNeedCategory ||
    (crop.minWaterNeed === 'low' ? 'Low' : crop.minWaterNeed === 'high' ? 'High' : 'Medium');
  const dropletCount = waterCategory === 'Low' ? 1 : waterCategory === 'High' ? 3 : 2;
  const waterLabel =
    waterCategory === 'Low'
      ? t('crops.waterLow') || 'Low'
      : waterCategory === 'High'
      ? t('crops.waterHigh') || 'High'
      : t('crops.waterMedium') || 'Medium';

  const rawDurationText = crop.durationShort || crop.durationDays || '120 Days';
  const durationText = rawDurationText.replace(/Days?/i, translateUnit('Days'));

  // Target location for Mandi Price link
  const targetState = farmSummary?.state || market.state || 'Punjab';
  const targetDistrict = farmSummary?.district || market.district || '';
  const priceTrendsHref = `/price-trends?commodity=${encodeURIComponent(crop.name)}&state=${encodeURIComponent(targetState)}${
    targetDistrict ? `&district=${encodeURIComponent(targetDistrict)}` : ''
  }`;
  const locationBtnLabel = targetDistrict || translateStateName(targetState);

  // Web Speech API Read-Aloud
  const handleListen = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    const rateVal = market.modalPrice ? Math.round(market.modalPrice) : 0;
    const estText = (earnings.formatted || '').replace('₹', '').replace('Lakh', language === 'pa' ? 'ਲੱਖ ਰੁਪਏ' : language === 'hi' ? 'लाख रुपये' : 'Lakh rupees');
    const acresVal = earnings.farmArea || farmSummary?.farmArea || 1;
    const areaUnit =
      language === 'hi' ? 'एकड़' : language === 'pa' ? 'ਏਕੜ' : 'acres';
    const spokenCrop = localizeCropForSpeech(crop.name, language);

    let speechText = '';
    if (language === 'pa') {
      speechText = `${spokenCrop}। ਸਮਾਂ ${durationText.replace('Days', 'ਦਿਨ')}। ਅੱਜ ਦਾ ਮੰਡੀ ਭਾਅ ${rateVal} ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਹੈ। ਤੁਹਾਡੇ ${acresVal} ${areaUnit} ਖੇਤ ਤੋਂ ਅੰਦਾਜ਼ਨ ਕਮਾਈ ${estText} ਹੋ ਸਕਦੀ ਹੈ।`;
    } else if (language === 'hi') {
      speechText = `${spokenCrop}। अवधि ${durationText.replace('Days', 'दिन')}। आज का मंडी भाव ${rateVal} रुपये प्रति क्विंटल है। आपके ${acresVal} ${areaUnit} खेत से अनुमानित कमाई ${estText} हो सकती है।`;
    } else {
      speechText = `${crop.name}. Crop duration is ${durationText}. Today's local mandi rate is ${rateVal} rupees per quintal. Estimated earnings for your ${acresVal} ${areaUnit} farm is ${earnings.formatted || ''}.`;
    }

    speakInLanguage(speechText, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E0DDD0] shadow-xs hover:shadow-md hover:border-[#245A3A]/40 transition-all overflow-hidden flex flex-col justify-between">
      {/* 1. Visual Crop Photo / Illustration Header */}
      <div>
        <div className={`relative bg-gradient-to-br ${visual.gradient} p-4 sm:p-5 border-b ${visual.ring}`}>
          <div className="flex items-start justify-between gap-2">
            {/* Ranking Badge */}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badge.bg}`}
            >
              <span>{badge.icon}</span>
              <span>{badge.text}</span>
            </span>

            {/* Audio Read-Aloud Button */}
            <button
              type="button"
              onClick={handleListen}
              aria-label={t('crops.listenLabel') || 'Listen to crop summary'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                isSpeaking
                  ? 'bg-[#245A3A] text-white border-[#245A3A] animate-pulse'
                  : 'bg-white/90 hover:bg-white text-[#1F2A20] border-[#E0DDD0] shadow-xs'
              }`}
            >
              <span>{isSpeaking ? '⏹️' : '🔊'}</span>
              <span>{isSpeaking ? t('crops.stopListening') || 'Stop' : t('crops.listenBtn') || 'Listen'}</span>
            </button>
          </div>

          {/* Crop Visual + Name */}
          <div className="flex items-center gap-4 mt-4">
            <div
              className={`w-16 h-16 rounded-2xl ${visual.pattern} border ${visual.ring} bg-white/80 flex items-center justify-center text-4xl shadow-xs shrink-0`}
            >
              {visual.emoji}
            </div>
            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#1F2A20] leading-tight truncate">
                {localName}
              </h3>
              {secondaryName && (
                <p className="text-xs font-semibold text-[#5B6C5D]">{secondaryName}</p>
              )}
              <p className="text-xs font-medium text-[#39473A] mt-0.5">{crop.seasons?.[0]}</p>
            </div>
          </div>
        </div>

        {/* 2. Three Large Visual Metric Boxes */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            {/* Metric 1: Duration */}
            <div className="bg-[#FAF9F3] rounded-xl border border-[#E0DDD0] p-3 text-center flex flex-col justify-center">
              <span className="text-lg mb-0.5">⏱️</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6C5D]">
                {t('crops.duration') || 'Duration'}
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#1F2A20] mt-0.5">
                {durationText}
              </span>
            </div>

            {/* Metric 2: Water Need */}
            <div className="bg-[#FAF9F3] rounded-xl border border-[#E0DDD0] p-3 text-center flex flex-col justify-center">
              <span className="text-base mb-0.5 tracking-tight">
                {'💧'.repeat(dropletCount)}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6C5D]">
                {t('crops.waterNeed') || 'Water Need'}
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#245A3A] mt-0.5">
                {waterLabel}
              </span>
            </div>

            {/* Metric 3: Estimated Earnings */}
            <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-3 text-center flex flex-col justify-center">
              <span className="text-lg mb-0.5">💰</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                {t('crops.estEarnings') || 'Est. Earnings'}
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-emerald-950 mt-0.5">
                {earnings.formatted || '—'}
              </span>
              <span className="text-[10px] font-medium text-emerald-800 leading-tight">
                {t('crops.forAcres', { count: earnings.farmArea || 1 }) ||
                  `for ${earnings.farmArea || 1} Acres`}
              </span>
            </div>
          </div>

          {/* 3. Live Local Mandi Rate & MSP Status */}
          <div className="bg-[#F4F3E8] rounded-xl border border-[#E0DDD0] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-[#5B6C5D] uppercase tracking-wider">
                📍 {market.locationLabel || t('crops.localMandiRate') || 'Local Mandi Rate'}
              </span>
              {crop.mspSupported ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-900 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span>✅</span>
                  <span>{t('crops.mspGuaranteed') || 'MSP Guaranteed'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full">
                  <span>⚠️</span>
                  <span>{t('crops.marketRateNoMsp') || 'Market Rate (No MSP)'}</span>
                </span>
              )}
            </div>

            {market.modalPrice ? (
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-extrabold text-[#245A3A] font-mono">
                    ₹{Math.round(market.modalPrice).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold text-[#5B6C5D]">
                    / {translateUnit('Quintal')}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#39473A] bg-white px-2 py-0.5 rounded-lg border border-[#E0DDD0]">
                  (₹{(market.modalPrice / 100).toFixed(2)} / {translateUnit('kg')})
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#5B6C5D]">
                {t('crops.priceUnavailable') || 'Price data unavailable'}
              </p>
            )}
          </div>

          {/* 4. Collapsed 'More Agronomic Details' Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FAF9F3] hover:bg-[#F4F3E8] border border-[#E0DDD0] text-xs font-bold text-[#245A3A] transition-colors cursor-pointer"
            >
              <span>
                📋 {t('crops.moreAgronomicDetails') || 'More Agronomic Details (ICAR / SAU)'}
              </span>
              <span>{showDetails ? '▲' : '▼'}</span>
            </button>

            {showDetails && (
              <div className="mt-2.5 p-3.5 bg-[#FAF9F3] rounded-xl border border-[#E0DDD0] space-y-2.5 text-xs text-[#39473A]">
                {crop.reasons?.length > 0 && (
                  <ul className="space-y-1.5">
                    {crop.reasons.map((r, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 bg-white p-2 rounded-lg border border-[#E0DDD0]/70"
                      >
                        <span className="text-sm shrink-0">{r.icon}</span>
                        <div>
                          <strong className="text-[#1F2A20]">{r.title}:</strong> {r.detail}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <p>
                  <strong className="text-[#1F2A20]">{t('crops.sowingWindowLabel')}</strong> {crop.sowingWindow}
                </p>
                <p>
                  <strong className="text-[#1F2A20]">{t('crops.agronomicTipsLabel')}</strong> {crop.cultivationTips}
                </p>
                <p>
                  <strong className="text-[#1F2A20]">{t('crops.rotationRoleLabel')}</strong> {crop.rotationRole}
                </p>
                {crop.sourceReference && (
                  <p className="text-[11px] text-[#5B6C5D] pt-1.5 border-t border-[#E0DDD0]">
                    <strong>{t('crops.sourceLabel')}</strong> {crop.sourceReference}{' '}
                    {crop.sourceUrl && (
                      <a
                        href={crop.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#245A3A] hover:underline font-semibold"
                      >
                        {t('crops.portalLink')}
                      </a>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Bold Actionable Bottom Button */}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5">
        <Link
          href={priceTrendsHref}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-sm font-bold shadow-xs transition-all"
        >
          <span>
            {t('crops.checkMandiPrice', { location: locationBtnLabel }) ||
              `Check ${locationBtnLabel} Mandi Price`}
          </span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
