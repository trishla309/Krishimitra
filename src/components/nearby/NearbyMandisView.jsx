'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useTranslation } from '@/i18n/LanguageContext';
import { speakInLanguage, stopSpeech, localizeCropForSpeech } from '@/lib/speech';
import { getPreferences } from '@/lib/preferences';

// next/dynamic with ssr: false lazy-loads Leaflet only in the browser (avoids window is not defined on SSR)
const MandiMap = dynamic(() => import('./MandiMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[360px] sm:h-[420px] rounded-2xl border border-[#E0DDD0] bg-[#FAF9F3] flex items-center justify-center text-xs font-semibold text-[#5B6C5D]">
      Loading interactive mandi map...
    </div>
  ),
});

export default function NearbyMandisView({ initialData, user, farmProfile }) {
  const { t, language, translateCropName, translateStateName, translateUnit } = useTranslation();

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  const [data, setData] = useState(initialData || null);
  const [selectedCrop, setSelectedCrop] = useState(initialData?.selectedCrop || 'Wheat');
  const [cropSearch, setCropSearch] = useState('');
  const [quantityQtl, setQuantityQtl] = useState(50);
  const [transportRatePerKm, setTransportRatePerKm] = useState(25);
  const [selectedMandiId, setSelectedMandiId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Sync URL ?commodity= query param & saved defaultTransportRate
  useEffect(() => {
    const prefs = getPreferences();
    if (typeof prefs.defaultTransportRate === 'number' && !isNaN(prefs.defaultTransportRate)) {
      setTransportRatePerKm(prefs.defaultTransportRate);
    }
    if (typeof window !== 'undefined') {
      const qCrop = new URLSearchParams(window.location.search).get('commodity');
      if (qCrop) setSelectedCrop(qCrop);
    }
  }, []);

  // Fetch updated local mandis when selectedCrop changes
  useEffect(() => {
    async function fetchUpdatedMandis() {
      if (!selectedCrop) return;
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('commodity', selectedCrop);
        params.set('sortBy', 'relevance');

        const res = await fetch(`/api/nearby-mandis?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to fetch nearby mandis:', err);
      } finally {
        setIsLoading(false);
      }
    }

    if (selectedCrop !== initialData?.selectedCrop) {
      fetchUpdatedMandis();
    }
  }, [selectedCrop, initialData?.selectedCrop]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const userLocation = data?.userLocation || {};
  const hasProfile = Boolean(userLocation.state && userLocation.district);
  const availableCrops = data?.availableCrops || [];

  // Farmer's saved crops as quick-tap buttons (fallback to top 4 staples)
  const quickCrops = useMemo(() => {
    const saved = Array.isArray(farmProfile?.currentCrops) && farmProfile.currentCrops.length > 0
      ? farmProfile.currentCrops
      : Array.isArray(data?.farmerCrops) && data.farmerCrops.length > 0
      ? data.farmerCrops
      : ['Wheat', 'Paddy', 'Mustard', 'Cotton'];
    const merged = Array.from(new Set([...saved, selectedCrop].filter(Boolean)));
    return merged.slice(0, 6);
  }, [farmProfile?.currentCrops, data?.farmerCrops, selectedCrop]);

  // Compute Net Cash in Hand for every local mandi
  const enrichedMandis = useMemo(() => {
    const raw = data?.mandis || [];
    const qty = Math.max(1, Number(quantityQtl) || 1);
    const rateKm = Math.max(0, Number(transportRatePerKm) || 0);

    return raw.map((m) => {
      const distKm = m.approxDistanceKm || 15;
      const grossValue = Math.round(qty * (m.modalPrice || 0));
      const estTransportCost = Math.round(distKm * rateKm);
      const netCashInHand = Math.max(0, grossValue - estTransportCost);

      return {
        ...m,
        grossValue,
        estTransportCost,
        netCashInHand,
      };
    });
  }, [data?.mandis, quantityQtl, transportRatePerKm]);

  // Find Best Net Profit Mandi
  const bestNetMandi = useMemo(() => {
    if (enrichedMandis.length === 0) return null;
    return enrichedMandis.reduce((best, curr) =>
      curr.netCashInHand > best.netCashInHand ? curr : best
    , enrichedMandis[0]);
  }, [enrichedMandis]);

  // Active tapped/selected mandi (defaults to Best Net Profit mandi)
  const activeMandi = useMemo(() => {
    if (enrichedMandis.length === 0) return null;
    return (
      enrichedMandis.find((m) => m._id === selectedMandiId) ||
      bestNetMandi ||
      enrichedMandis[0]
    );
  }, [enrichedMandis, selectedMandiId, bestNetMandi]);

  const handleCropSearchSubmit = (e) => {
    e.preventDefault();
    const q = cropSearch.trim();
    if (!q) return;
    const match = availableCrops.find((c) => c.toLowerCase() === q.toLowerCase()) ||
      availableCrops.find((c) => c.toLowerCase().includes(q.toLowerCase())) ||
      q;
    setSelectedCrop(match);
    setSelectedMandiId(null);
  };

  // Web Speech API Read-Aloud for selected mandi
  const handleListen = (mandi) => {
    if (!mandi) return;
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    const rate = Math.round(mandi.modalPrice || 0);
    const dist = mandi.approxDistanceKm || 15;
    const netCash = Math.round(mandi.netCashInHand || 0).toLocaleString('en-IN');
    const spokenCrop = localizeCropForSpeech(selectedCrop, language);

    let text = '';
    if (language === 'pa') {
      text = `${mandi.market} ਮੰਡੀ। ਅੱਜ ਦਾ ${spokenCrop} ਦਾ ਭਾਅ ${rate} ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਹੈ। ਦੂਰੀ ਲਗਭਗ ${dist} ਕਿਲੋਮੀਟਰ ਹੈ। ${quantityQtl} ਕੁਇੰਟਲ ਵੇਚਣ 'ਤੇ ਖਰਚਾ ਕੱਟ ਕੇ ਤੁਹਾਡੇ ਹੱਥ ਵਿੱਚ ${netCash} ਰੁਪਏ ਆਉਣਗੇ।`;
    } else if (language === 'hi') {
      text = `${mandi.market} मंडी। आज का ${spokenCrop} का भाव ${rate} रुपये प्रति क्विंटल है। दूरी लगभग ${dist} किलोमीटर है। ${quantityQtl} क्विंटल बेचने पर भाड़ा काटकर आपके हाथ में ${netCash} रुपये आएंगे।`;
    } else {
      text = `${mandi.market} Mandi. Today's ${spokenCrop} rate is ${rate} rupees per quintal. Approximate distance is ${dist} kilometers. For ${quantityQtl} quintals, estimated net cash in hand after transport is ${netCash} rupees.`;
    }

    speakInLanguage(text, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const getGoogleMapsGateUrl = (mandi) => {
    const query = `${mandi.market} ${mandi.district} ${mandi.state} Grain Market`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  const getWhatsAppShareUrl = (mandi) => {
    const gateUrl = getGoogleMapsGateUrl(mandi);
    const msg = `🌾 *${selectedCrop} Rate — ${mandi.market} Mandi (${mandi.district}, ${mandi.state})*\n• Rate: ₹${Math.round(mandi.modalPrice).toLocaleString('en-IN')}/Qtl (₹${(mandi.modalPrice / 100).toFixed(2)}/kg)\n• Distance: ~${mandi.approxDistanceKm} km\n• Est. Net Cash (${quantityQtl} Qtl): ₹${mandi.netCashInHand.toLocaleString('en-IN')}\n📍 Mandi Gate: ${gateUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E0DDD0]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#245A3A]/10 text-xs font-semibold text-[#245A3A]">
            <span>📍</span>{' '}
            {userLocation.state
              ? `${userLocation.district ? `${userLocation.district}, ` : ''}${translateStateName(userLocation.state)}`
              : t('selling.localApmcHub')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('nav.nearbyMandis') || 'Best Mandi Near Me'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!hasProfile && (
            <Link
              href="/my-farm"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D9A441] hover:bg-[#c49132] text-[#1F2A20] font-bold text-xs transition-colors shadow-xs"
            >
              <span>⚙️</span>
              <span>{t('selling.setFarmLocation')}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Controls: Farmer's Saved Crops + Search & Harvest Quantity + Transport Calculator */}
      <div className="bg-white p-5 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
        {/* Row 1: Saved Crops Quick-Tap + Search Crop */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#39473A] shrink-0">
              {t('selling.yourCrops') || 'Your Crops'}:
            </span>
            {quickCrops.map((crop) => (
              <button
                key={crop}
                type="button"
                onClick={() => {
                  setSelectedCrop(crop);
                  setSelectedMandiId(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  selectedCrop.toLowerCase() === crop.toLowerCase()
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'bg-[#F4F3E8] text-[#39473A] hover:bg-[#E0DDD0]'
                }`}
              >
                {translateCropName(crop)}
              </button>
            ))}
          </div>

          <form onSubmit={handleCropSearchSubmit} className="flex items-center gap-2">
            <input
              type="text"
              list="km-available-crops"
              value={cropSearch}
              onChange={(e) => setCropSearch(e.target.value)}
              placeholder={t('selling.searchCropPlaceholder') || 'Search any crop...'}
              className="px-3.5 py-2 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-xs sm:text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none w-48 sm:w-56"
            />
            <datalist id="km-available-crops">
              {availableCrops.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {t('selling.goBtn')}
            </button>
          </form>
        </div>

        {/* Row 2: Quantity to Sell (Quintals) + Transport Rate */}
        <div className="pt-3 border-t border-[#E0DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#39473A]">
              {t('selling.quantityToSell') || 'Quantity to Sell (Qtl)'}:
            </span>
            {[10, 25, 50, 100].map((qty) => (
              <button
                key={qty}
                type="button"
                onClick={() => setQuantityQtl(qty)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  Number(quantityQtl) === qty
                    ? 'bg-[#D9A441] text-[#1F2A20] border-[#D9A441] shadow-2xs'
                    : 'bg-[#FAF9F3] text-[#39473A] border-[#E0DDD0] hover:bg-[#F4F3E8]'
                }`}
              >
                {qty} {translateUnit('Qtl')}
              </button>
            ))}
            <input
              type="number"
              min="1"
              max="5000"
              value={quantityQtl}
              onChange={(e) => setQuantityQtl(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#D5D2C2] bg-white text-xs font-bold text-[#1F2A20] text-center"
              aria-label="Custom quantity in quintals"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="transport-rate" className="text-xs font-bold text-[#39473A]">
              {t('selling.transportCostPerKm') || 'Transport Cost (₹/km)'}:
            </label>
            <input
              id="transport-rate"
              type="number"
              min="0"
              max="500"
              value={transportRatePerKm}
              onChange={(e) => setTransportRatePerKm(Math.max(0, Number(e.target.value) || 0))}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#D5D2C2] bg-white text-xs font-bold text-[#1F2A20] text-center"
            />
          </div>
        </div>
      </div>

      {/* Interactive Map + Tap-a-Pin Large-Print Summary Panel */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#E0DDD0] p-16 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#245A3A] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs sm:text-sm font-semibold text-[#5B6C5D]">
            {t('selling.findingMandis', { crop: translateCropName(selectedCrop) })}
          </p>
        </div>
      ) : enrichedMandis.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Interactive Leaflet Map */}
          <div className="lg:col-span-7">
            <MandiMap
              farmLocation={userLocation}
              mandis={enrichedMandis}
              bestNetMandiId={bestNetMandi?._id}
              selectedMandiId={activeMandi?._id}
              onSelectMandi={(m) => setSelectedMandiId(m._id)}
            />
          </div>

          {/* Right 5 Cols: Tap-a-Pin Large-Print Summary Panel */}
          {activeMandi && (
            <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-[#245A3A]/30 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                    {activeMandi._id === bestNetMandi?._id && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">
                        ★ {t('selling.bestNetProfit') || 'Best Net Profit'}
                      </span>
                    )}
                    {activeMandi.isOlderRate && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        🕒 {t('selling.olderRateBadge') || 'Older Rate'} ({formatShortDate(activeMandi.arrivalDate)})
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#1F2A20]">
                    {activeMandi.market} {t('selling.mandiSuffix')}
                  </h2>
                  <p className="text-xs font-semibold text-[#5B6C5D]">
                    {activeMandi.district}, {translateStateName(activeMandi.state)} • 📅 {activeMandi.arrivalDate}
                  </p>
                </div>

                {/* Audio Read-Aloud Button */}
                <button
                  type="button"
                  onClick={() => handleListen(activeMandi)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                    isSpeaking
                      ? 'bg-[#245A3A] text-white border-[#245A3A] animate-pulse'
                      : 'bg-[#FAF9F3] hover:bg-[#F4F3E8] text-[#1F2A20] border-[#E0DDD0]'
                  }`}
                >
                  <span>{isSpeaking ? '⏹️' : '🔊'}</span>
                  <span>{isSpeaking ? t('selling.stopBtn') || 'Stop' : t('selling.listenBtn') || 'Listen'}</span>
                </button>
              </div>

              {/* Today's Modal Rate */}
              <div className="p-4 rounded-xl bg-[#FAF9F3] border border-[#E0DDD0] flex items-baseline justify-between">
                <div>
                  <span className="text-[11px] font-bold text-[#5B6C5D] uppercase block">
                    {t('selling.todaysModalRate') || "Today's Modal Rate"} ({translateCropName(selectedCrop)})
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-[#245A3A] font-mono">
                    ₹{Math.round(activeMandi.modalPrice).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold text-[#5B6C5D]"> / {translateUnit('Quintal')}</span>
                </div>
                <span className="text-sm font-extrabold text-[#1F2A20] bg-white px-2.5 py-1 rounded-lg border border-[#E0DDD0]">
                  ₹{(activeMandi.modalPrice / 100).toFixed(2)} / {translateUnit('kg')}
                </span>
              </div>

              {/* Distance, Transport Cost, Net Cash in Hand */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#F4F3E8] border border-[#E0DDD0]">
                  <span className="text-[10px] font-bold text-[#5B6C5D] uppercase block">
                    {t('selling.distanceLabel') || 'Distance'}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-[#1F2A20]">
                    ~{activeMandi.approxDistanceKm} {translateUnit('km')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#F4F3E8] border border-[#E0DDD0]">
                  <span className="text-[10px] font-bold text-[#5B6C5D] uppercase block">
                    {t('selling.transportLabel') || 'Transport'}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-amber-900">
                    -₹{activeMandi.estTransportCost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                    {t('selling.netCashLabel') || 'Net Cash'}
                  </span>
                  <span className="text-sm sm:text-base font-black text-emerald-950">
                    ₹{activeMandi.netCashInHand.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Google Maps Mandi Gate & WhatsApp Share */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <a
                  href={getGoogleMapsGateUrl(activeMandi)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-bold shadow-xs transition-all"
                >
                  <span>📍</span>
                  <span>{t('selling.openMandiGateMaps') || 'Open Mandi Gate in Maps'}</span>
                </a>

                <a
                  href={getWhatsAppShareUrl(activeMandi)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
                >
                  <span>📲</span>
                  <span>{t('selling.shareWhatsApp') || 'Share on WhatsApp'}</span>
                </a>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E0DDD0] p-12 text-center space-y-3">
          <span className="text-3xl">🌾</span>
          <p className="text-sm font-bold text-[#1F2A20]">
            {t('selling.noMandisFound', {
              crop: translateCropName(selectedCrop),
              state: translateStateName(userLocation.state || ''),
            })}
          </p>
          <p className="text-xs text-[#5B6C5D]">{t('selling.tryAnotherCrop')}</p>
        </div>
      )}

      {/* Local Mandis Comparison Cards (Tap to Highlight on Map) */}
      {enrichedMandis.length > 0 && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#1F2A20]">
              {t('selling.allLocalMandis', {
                state: translateStateName(userLocation.state || ''),
                count: enrichedMandis.length,
              })}
            </h2>
            <span className="text-xs text-[#5B6C5D]">{t('selling.tapCardHint')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {enrichedMandis.map((mandi) => {
              const isBest = mandi._id === bestNetMandi?._id;
              const isSelected = mandi._id === activeMandi?._id;

              return (
                <button
                  key={mandi._id}
                  type="button"
                  onClick={() => setSelectedMandiId(mandi._id)}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                    isSelected
                      ? 'bg-emerald-50/70 border-[#245A3A] ring-2 ring-[#245A3A]/20'
                      : isBest
                      ? 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-500'
                      : 'bg-[#FAF9F3] border-[#E0DDD0] hover:border-[#245A3A]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-[#5B6C5D]">
                      ~{mandi.approxDistanceKm} km • {mandi.district}
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {mandi.isOlderRate && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {t('selling.olderRateBadge') || 'Older Rate'} ({formatShortDate(mandi.arrivalDate)})
                        </span>
                      )}
                      {isBest && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">
                          ★ {t('selling.bestNetProfit') || 'Best Net Profit'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-base text-[#1F2A20]">
                      {mandi.market} {t('selling.mandiSuffix')}
                    </h3>
                  </div>

                  <div className="flex items-baseline justify-between pt-1 border-t border-[#E0DDD0]">
                    <div>
                      <span className="text-[10px] text-[#5B6C5D] block">
                        {t('selling.modalRateLabel') || 'Modal Rate'}
                      </span>
                      <span className="text-lg font-black text-[#245A3A]">
                        ₹{Math.round(mandi.modalPrice).toLocaleString('en-IN')}/{translateUnit('Qtl')}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-emerald-800 font-bold block">
                        {t('selling.estNetCashLabel') || 'Est. Net Cash'}
                      </span>
                      <span className="text-base font-extrabold text-emerald-950">
                        ₹{mandi.netCashInHand.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
