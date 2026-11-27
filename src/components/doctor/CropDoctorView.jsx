'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import { SAMPLE_CASES } from '@/data/cropDiseasesKnowledge';

/**
 * Client-side HTML5 canvas image compressor.
 * Resizes large smartphone camera photos (e.g. 10MB) to max 1200px width/height and 85% JPEG quality.
 */
async function compressImageToDataUrl(file, maxDimension = 1200, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.src = readerEvent.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function CropDoctorView({ user, farmProfile }) {
  const { t, language } = useTranslation();
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // Field Context States
  const [selectedCrop, setSelectedCrop] = useState('Auto');
  const [selectedPart, setSelectedPart] = useState('Leaf');
  const [selectedRegion, setSelectedRegion] = useState(
    farmProfile?.state || 'Punjab'
  );

  // 3 Quick-Tap Agronomic Context Selectors
  const [cropStage, setCropStage] = useState('Growing / Tillering');
  const [spreadPattern, setSpreadPattern] = useState('Few plants / Isolated');
  const [recentWeather, setRecentWeather] = useState('Normal / Dry');

  // Image & Diagnosis State
  const [imagePreview, setImagePreview] = useState(null);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Interactive Follow-up Chat states
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Past Diagnosis History
  const [scanHistory, setScanHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  // Load history on initial mount
  useEffect(() => {
    async function fetchHistory() {
      try {
        setIsHistoryLoading(true);
        const res = await fetch('/api/crop-doctor/history');
        if (res.ok) {
          const data = await res.json();
          if (data.history) setScanHistory(data.history);
        }
      } catch (err) {
        console.warn('Could not load diagnosis history:', err.message);
      } finally {
        setIsHistoryLoading(false);
      }
    }
    fetchHistory();
  }, []);

  // Quick suggested questions
  const quickQuestions = [
    'What is the exact mixing ratio and safest time of day to spray?',
    'Is there an effective organic or homemade spray alternative?',
    'Can this crop be saved, and how many days will it take to recover?',
    'Is this chemical harmful to cattle or honeybees near the field?',
  ];

  // Process chosen or captured file
  const handleFileSelected = async (file) => {
    if (!file) return;
    setErrorMsg('');
    setActiveSampleId(null);
    setDiagnosisResult(null);
    setChatMessages([]);

    try {
      // Client-side downscaling and compression to prevent 413 or rural timeout
      const compressed = await compressImageToDataUrl(file, 1200, 0.85);
      setImagePreview(compressed);
    } catch (err) {
      setErrorMsg('Failed to process image. Please try taking a different photo.');
    }
  };

  // Handle sample selection
  const handleSelectSample = (sample) => {
    setActiveSampleId(sample.id);
    setSelectedCrop(sample.crop);
    setSelectedPart(sample.plantPart);
    setSelectedRegion(sample.region);
    setImagePreview(null);
    setDiagnosisResult(null);
    setChatMessages([]);
    setErrorMsg('');
  };

  // Trigger analysis
  const handleAnalyze = async () => {
    if (!imagePreview && !activeSampleId) {
      setErrorMsg('Please upload a crop photo or choose one of the verified sample cards.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    setDiagnosisResult(null);
    setChatMessages([]);

    try {
      const res = await fetch('/api/crop-doctor/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imagePreview,
          crop: selectedCrop,
          plantPart: selectedPart,
          region: selectedRegion,
          sampleId: activeSampleId,
          cropStage,
          spreadPattern,
          recentWeather,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to analyze crop photo.');
      }

      setDiagnosisResult(data);

      // Refresh recent scan history
      fetch('/api/crop-doctor/history')
        .then((r) => r.json())
        .then((hData) => {
          if (hData.history) setScanHistory(hData.history);
        })
        .catch(() => {});
    } catch (err) {
      setErrorMsg(err.message || 'Error communicating with Crop Doctor service.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle sending follow-up chat question with image context attached
  const handleSendFollowUp = async (questionText) => {
    const q = questionText || chatInput;
    if (!q || !q.trim() || isChatLoading) return;

    const userMsg = { role: 'user', content: q.trim() };
    const updatedHistory = [...chatMessages, userMsg];
    setChatMessages(updatedHistory);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/crop-doctor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.trim(),
          diagnosis: diagnosisResult?.data,
          history: updatedHistory,
          language,
          image: imagePreview, // sends continuous visual context
        }),
      });

      const data = await res.json();
      if (res.ok && data.reply) {
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.reply, source: data.source },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: 'Could not fetch follow-up advice right now. Please consult your local KVK.',
          },
        ]);
      }
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Consultation network error. Please verify your connection.',
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6C5D]">
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E0DDD0] hover:bg-[#FAF9F3] text-[#245A3A] font-semibold transition-colors shadow-2xs"
          >
            ← {t('common.backToDashboard')}
          </Link>
          <span className="hidden sm:inline text-neutral-400">•</span>
          <span className="hidden sm:inline">Home</span>
          <span className="hidden sm:inline text-neutral-400">/</span>
          <span className="hidden sm:inline">Agriculture</span>
          <span className="hidden sm:inline text-neutral-400">/</span>
          <span className="font-semibold text-[#1F2A20]">Crop Photo Check &amp; Agronomic Doctor</span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
              AI Crop Photo Check &amp; Plant Doctor
            </h1>
            <p className="text-xs sm:text-sm text-[#5B6C5D] mt-1">
              Field photograph diagnostic engine with 3-tier confidence routing, ICAR/PAU treatments, and Pre-Harvest residue safety locks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold shadow-2xs flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Multimodal Vision AI Active
            </span>
          </div>
        </div>
      </div>

      {/* Main Diagnosis Card */}
      <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <h2 className="text-xl font-bold text-[#1F2A20]">
            Photo Diagnosis &amp; Agronomic Parameters
          </h2>
          <p className="text-xs text-[#5B6C5D] mt-0.5">
            Provide optional crop stage and field context to significantly sharpen diagnosis accuracy.
          </p>
        </div>

        {/* 1. Basic Crop Parameters (3 Columns) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Crop Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F2A20]">
              Select crop <span className="text-[#5B6C5D] font-normal">(recommended)</span>
            </label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            >
              <option value="Auto">Auto (let AI identify from photo)</option>
              <option value="Wheat">Wheat (गेंहू / ਕਣਕ)</option>
              <option value="Paddy">Paddy / Rice (धान / ਝੋਨਾ)</option>
              <option value="Potato">Potato (आलू / ਆਲੂ)</option>
              <option value="Tomato">Tomato (टमाटर / ਟਮਾਟਰ)</option>
              <option value="Mustard">Mustard (सरसों / ਸਰ੍ਹੋਂ)</option>
              <option value="Cotton">Cotton (कपास / ਨਰਮਾ)</option>
              <option value="Maize">Maize (मक्का / ਮੱਕੀ)</option>
              <option value="Chilli">Chilli (मिर्च / ਮਿਰਚ)</option>
              <option value="Gram">Gram / Chickpea (चना / ਛੋਲੇ)</option>
            </select>
          </div>

          {/* Plant Part */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F2A20]">
              Plant part <span className="text-[#5B6C5D] font-normal">(optional)</span>
            </label>
            <select
              value={selectedPart}
              onChange={(e) => setSelectedPart(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            >
              <option value="Leaf">Leaf (पत्ती / ਪੱਤਾ)</option>
              <option value="Stem">Stem / Stalk (तना / ਤਣਾ)</option>
              <option value="Root">Root / Collar (जड़ / ਜੜ੍ਹ)</option>
              <option value="Fruit">Fruit / Pod (फल / ਫ਼ਲ)</option>
              <option value="Earhead">Ear head / Panicle (बाली / ਸਿੱਟਾ)</option>
            </select>
          </div>

          {/* Region */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F2A20]">Region</label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            >
              <option value="Punjab">Punjab</option>
              <option value="Haryana">Haryana</option>
              <option value="Uttar Pradesh">Uttar Pradesh</option>
              <option value="Rajasthan">Rajasthan</option>
              <option value="Madhya Pradesh">Madhya Pradesh</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="All India">All India</option>
            </select>
          </div>
        </div>

        {/* 2. Three Quick-Tap Field Context Selectors */}
        <div className="p-4 rounded-xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1F2A20] uppercase tracking-wider flex items-center gap-1.5">
              <span>🌾</span> Field Context Quick-Selectors
            </span>
            <span className="text-[11px] text-[#5B6C5D]">Feeds directly into Vision Reasoning</span>
          </div>

          {/* Context 1: Crop Growth Stage */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#39473A] block">
              1. Growth Stage of the Crop:
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                'Seedling / Emergence',
                'Growing / Tillering',
                'Flowering / Heading',
                'Grain Fill / Pod Formation',
                'Ready for Harvest / Mature',
              ].map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setCropStage(stage)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                    cropStage === stage
                      ? 'bg-[#245A3A] text-white border-[#245A3A] shadow-2xs font-semibold'
                      : 'bg-white border-[#E0DDD0] text-[#39473A] hover:bg-white/80'
                  }`}
                >
                  {stage === 'Ready for Harvest / Mature' ? '🛑 ' : ''}
                  {stage}
                </button>
              ))}
            </div>
            {cropStage === 'Ready for Harvest / Mature' && (
              <p className="text-[11px] text-amber-800 font-semibold mt-1">
                ⚠️ Harvest-stage safety mode activated: Foliar chemicals will be withheld to prevent residue hazard.
              </p>
            )}
          </div>

          {/* Context 2: Field Spread Pattern */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#39473A] block">
              2. Field Spread Pattern:
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                'Single plant / Isolated',
                'Patches / Localized spots',
                'Whole field / Widespread',
              ].map((spread) => (
                <button
                  key={spread}
                  type="button"
                  onClick={() => setSpreadPattern(spread)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                    spreadPattern === spread
                      ? 'bg-[#245A3A] text-white border-[#245A3A] shadow-2xs font-semibold'
                      : 'bg-white border-[#E0DDD0] text-[#39473A] hover:bg-white/80'
                  }`}
                >
                  {spread}
                </button>
              ))}
            </div>
          </div>

          {/* Context 3: Recent Weather / Field Event */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#39473A] block">
              3. Recent Weather or Field Event:
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                'Normal / Dry',
                'Recent Rain / High Dew',
                'Hail / Strong Winds',
                'Recently Sprayed Fertilizers/Chemicals',
              ].map((weather) => (
                <button
                  key={weather}
                  type="button"
                  onClick={() => setRecentWeather(weather)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                    recentWeather === weather
                      ? 'bg-[#245A3A] text-white border-[#245A3A] shadow-2xs font-semibold'
                      : 'bg-white border-[#E0DDD0] text-[#39473A] hover:bg-white/80'
                  }`}
                >
                  {weather === 'Hail / Strong Winds' ? '💨 ' : ''}
                  {weather}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Drag & Drop Upload Dropzone with Direct Camera & Gallery Buttons */}
        <div className="space-y-3">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          <div
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-all ${
              imagePreview || activeSampleId
                ? 'border-[#245A3A] bg-[#245A3A]/5'
                : 'border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50/60'
            }`}
          >
            {imagePreview ? (
              <div className="space-y-3">
                <div className="max-w-xs mx-auto overflow-hidden rounded-xl shadow-md border border-[#E0DDD0]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Crop sample preview" className="w-full h-48 object-cover" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs font-bold text-[#245A3A]">Photo ready (compressed for quick AI analysis)</span>
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white border border-[#E0DDD0] font-semibold text-[#1F2A20] hover:bg-[#FAF9F3]"
                  >
                    📸 Retake Camera Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white border border-[#E0DDD0] font-semibold text-[#1F2A20] hover:bg-[#FAF9F3]"
                  >
                    🖼️ Choose Different File
                  </button>
                </div>
              </div>
            ) : activeSampleId ? (
              <div className="space-y-2">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-white border border-[#E0DDD0] flex items-center justify-center text-3xl shadow-xs">
                  {SAMPLE_CASES.find((s) => s.id === activeSampleId)?.imagePlaceholder || '🌾'}
                </div>
                <h4 className="font-bold text-sm text-[#1F2A20]">
                  Verified Reference Selected: {SAMPLE_CASES.find((s) => s.id === activeSampleId)?.title}
                </h4>
                <p className="text-xs text-[#5B6C5D] max-w-md mx-auto">
                  {SAMPLE_CASES.find((s) => s.id === activeSampleId)?.description}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSampleId(null)}
                  className="text-xs text-stone-500 underline pt-1"
                >
                  Clear reference case
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-3xl shadow-2xs">
                  📷
                </div>
                <div>
                  <h4 className="font-bold text-base text-[#1F2A20]">Take or upload a crop photo</h4>
                  <p className="text-xs text-[#5B6C5D] mt-0.5">
                    Capture an individual affected leaf, stem, or earhead in daylight
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#245A3A] text-white text-xs font-bold hover:bg-[#1a442b] shadow-xs"
                  >
                    <span>📸</span> Take Photo (Camera)
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E0DDD0] text-xs font-bold text-[#1F2A20] hover:bg-[#FAF9F3] shadow-xs"
                  >
                    <span>🖼️</span> Browse Files / Gallery
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Sample Selector */}
        <div className="space-y-2 pt-1">
          <span className="text-xs font-semibold text-[#5B6C5D] block">
            Or test with verified PAU / ICAR reference cases:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_CASES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSelectSample(sample)}
                className={`text-xs px-3 py-1.5 rounded-xl border transition-all text-left flex items-center gap-1.5 ${
                  activeSampleId === sample.id
                    ? 'bg-[#245A3A] text-white border-[#245A3A] shadow-xs'
                    : 'bg-white border-[#E0DDD0] text-[#39473A] hover:bg-[#FAF9F3]'
                }`}
              >
                <span>{sample.imagePlaceholder}</span>
                <span className="font-semibold">{sample.title}</span>
                <span className="text-[10px] opacity-80">({sample.badge})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Error notification if any */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-center gap-2.5">
            <span className="text-base">⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isLoading}
            className={`w-full py-4 px-6 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2.5 ${
              isLoading
                ? 'bg-[#245A3A]/70 text-white cursor-not-allowed'
                : 'bg-[#245A3A] hover:bg-[#1a442b] text-white shadow-sm hover:shadow-md'
            }`}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Analyzing Image Pixels &amp; Agronomic Reasoning with Gemini AI...</span>
              </>
            ) : (
              <>
                <span>🔬</span>
                <span>Run Intelligent Crop Diagnosis</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* DIAGNOSTIC RESULTS DISPLAY (3-Tier Confidence Routing Engine)  */}
      {/* ============================================================== */}
      {diagnosisResult && diagnosisResult.data && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* TIER 3: SMART ESCALATION CARD (< 60% Confidence or Blurry) */}
          {diagnosisResult.data.confidenceTier === 'ESCALATION' && (
            <div className="rounded-2xl bg-amber-50/90 border-2 border-amber-400 p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-start gap-3.5">
                <span className="text-3xl">🛡️</span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-extrabold text-amber-950">
                      Smart Diagnostic Escalation — Low Visual Certainty
                    </h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900">
                      Confidence: {diagnosisResult.data.confidenceScore}% (Below 60% Gate)
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed font-medium">
                    To protect your crop and avoid spraying inappropriate chemicals, automated diagnosis was blocked because the photo is either blurry, too distant, or lacking clear diagnostic lesions.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-amber-300 space-y-2 text-xs text-amber-950">
                <h4 className="font-bold text-amber-900 flex items-center gap-1.5">
                  <span>📋</span> Recommended Action Protocol:
                </h4>
                <div className="whitespace-pre-line leading-relaxed pl-5">
                  {diagnosisResult.data.escalationAdvisory}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-[#245A3A] text-white text-xs font-bold hover:bg-[#1a442b]"
                >
                  📸 Retake Closer Photo in Daylight
                </button>
                <a
                  href="tel:18001801551"
                  className="px-4 py-2.5 rounded-xl bg-white border border-[#E0DDD0] text-xs font-bold text-[#1F2A20] hover:bg-[#FAF9F3]"
                >
                  📞 Call Kisan Call Centre (1800-180-1551)
                </a>
              </div>
            </div>
          )}

          {/* TIER 1 & TIER 2: CONFIRMED OR DIFFERENTIAL DIAGNOSIS */}
          {diagnosisResult.data.confidenceTier !== 'ESCALATION' && (
            <div className="rounded-2xl bg-white border border-[#245A3A] p-6 sm:p-8 shadow-md space-y-6">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E0DDD0]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Category Badge */}
                    {diagnosisResult.data.category === 'HEALTHY_CROP' ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-700 text-white flex items-center gap-1">
                        🌱 Healthy Crop — No Spray Needed
                      </span>
                    ) : diagnosisResult.data.category === 'ABIOTIC_PHYSICAL_DAMAGE' ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-700 text-white flex items-center gap-1">
                        💨 Abiotic / Weather Damage — Non-Pathogenic
                      </span>
                    ) : (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#245A3A] text-white">
                        {diagnosisResult.data.confidenceTier === 'CONFIRMED'
                          ? '🎯 Confirmed Diagnosis'
                          : '⚡ Differential Possibility'}
                      </span>
                    )}

                    <span className="text-[11px] text-[#5B6C5D] font-mono">
                      Engine: {diagnosisResult.source}
                    </span>
                  </div>

                  <h3 className="text-2xl font-extrabold text-[#1F2A20]">
                    {diagnosisResult.data.diseaseName}
                  </h3>
                  <p className="text-xs text-[#5B6C5D] italic">
                    Classification / Causation: {diagnosisResult.data.scientificName}
                  </p>
                  {diagnosisResult.data.crop && (
                    <p className="text-xs font-semibold text-[#245A3A]">
                      Identified Crop: {diagnosisResult.data.crop}
                    </p>
                  )}
                </div>

                {/* Score & Severity Badges */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300">
                    🎯 {diagnosisResult.data.confidenceScore}% Certainty
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${
                      diagnosisResult.data.severity === 'None'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : diagnosisResult.data.severity === 'Critical'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    Severity: {diagnosisResult.data.severity}
                  </span>
                </div>
              </div>

              {/* Pre-Harvest Interval (PHI) Lock Warning Banner */}
              {diagnosisResult.data.phiWarning && (
                <div className="p-4 rounded-xl bg-rose-50 border-2 border-rose-400 text-xs text-rose-950 flex items-start gap-3">
                  <span className="text-2xl shrink-0">🛑</span>
                  <div className="space-y-1">
                    <strong className="font-extrabold text-sm text-rose-900 block">
                      Pre-Harvest Interval (PHI) Chemical Spray Lock Active
                    </strong>
                    <p className="leading-relaxed">
                      Your crop was indicated as <strong>Ready for Harvest / Mature</strong>. In accordance with PAU and ICAR food safety norms, all chemical fungicide and insecticide dosages have been automatically suppressed to prevent toxic pesticide residues in marketed food.
                    </p>
                  </div>
                </div>
              )}

              {/* TIER 2 Differential Banner (if confidence between 60% and 84%) */}
              {diagnosisResult.data.confidenceTier === 'DIFFERENTIAL' && (
                <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-300 text-xs text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <span>⚡</span>
                    <span>Confidence is 60%–84% (Look-Alike Symptoms Detected)</span>
                  </div>
                  <p className="leading-relaxed">
                    Heavy chemical spray recommendations have been withheld because symptoms resemble more than one condition. Review the potential look-alikes below and take a closer photo before applying any synthetic chemical.
                  </p>
                  {diagnosisResult.data.differentials?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {diagnosisResult.data.differentials.map((diff, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-white border border-amber-200 text-[11px]">
                          <strong className="text-amber-950 font-bold block">{diff.name} ({diff.probability})</strong>
                          <span className="text-stone-600 block mt-0.5">{diff.distinguishingFeature}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Diagnostic Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Strictly Observed Visual Symptoms (from actual pixels) */}
                <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3">
                  <h4 className="font-bold text-sm text-[#1F2A20] flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span>🔍</span> Observed Visual Signs
                    </span>
                    <span className="text-[10px] font-mono text-[#5B6C5D] font-normal">
                      Pixel-verified
                    </span>
                  </h4>
                  <ul className="space-y-2 text-xs text-[#39473A]">
                    {diagnosisResult.data.visualSymptoms?.map((sym, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#245A3A] font-bold">•</span>
                        <span className="leading-relaxed">{sym}</span>
                      </li>
                    ))}
                  </ul>
                  {diagnosisResult.data.favorableConditions && (
                    <div className="pt-2 border-t border-[#E0DDD0]/60 text-[11px] text-[#5B6C5D]">
                      <strong>Environmental Triggers:</strong> {diagnosisResult.data.favorableConditions}
                    </div>
                  )}
                </div>

                {/* 2. Immediate Action & Dosage */}
                <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                  <h4 className="font-bold text-sm text-emerald-900 flex items-center gap-2">
                    <span>🧪</span> Immediate Actions &amp; Dosage Protocol
                  </h4>
                  <ul className="space-y-2.5 text-xs text-emerald-950">
                    {diagnosisResult.data.immediateChemicalAction?.map((act, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-white/80 p-2.5 rounded-xl border border-emerald-200/80">
                        <span className="text-emerald-700 font-bold shrink-0">✔</span>
                        <span className="leading-relaxed font-medium">{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 3. Organic Remedies */}
                <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3">
                  <h4 className="font-bold text-sm text-amber-900 flex items-center gap-2">
                    <span>🌿</span> Organic &amp; Biological Remedies
                  </h4>
                  <ul className="space-y-2 text-xs text-amber-950">
                    {diagnosisResult.data.organicRemedy?.map((org, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-700 font-bold">•</span>
                        <span className="leading-relaxed">{org}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 4. Cultural Prevention & Field Care */}
                <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3">
                  <h4 className="font-bold text-sm text-[#1F2A20] flex items-center gap-2">
                    <span>🌾</span> Cultural Prevention &amp; Resistant Varieties
                  </h4>
                  <ul className="space-y-2 text-xs text-[#39473A]">
                    {diagnosisResult.data.culturalPrevention?.map((prev, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#245A3A] font-bold">•</span>
                        <span className="leading-relaxed">{prev}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Responsible AI Disclaimer */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700 flex items-start gap-2.5">
                <span className="text-base shrink-0">ℹ️</span>
                <div className="leading-relaxed">
                  <strong>Agronomic Advisory Notice:</strong> Verified against ICAR &amp; PAU guidelines for early crop health screening. For large-scale chemical applications, verify symptoms with your local Block Agriculture Officer (BAO) or KVK agronomist.
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* INTERACTIVE FOLLOW-UP CHAT WITH MULTIMODAL CONTEXT             */}
          {/* ============================================================== */}
          <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E0DDD0]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#245A3A] text-white flex items-center justify-center font-bold text-base shadow-2xs">
                  💬
                </div>
                <div>
                  <h4 className="font-bold text-base text-[#1F2A20]">
                    Ask AI Agronomist a Follow-up Question
                  </h4>
                  <p className="text-xs text-[#5B6C5D]">
                    Have specific questions about spraying, mixing with urea, weather safety, or recovery timeline?
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#245A3A] bg-[#245A3A]/10 px-2.5 py-1 rounded-full">
                Multimodal Context Retained
              </span>
            </div>

            {/* Quick Suggested Questions */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-[#5B6C5D] block">
                Quick Questions you can ask with 1 click:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendFollowUp(q)}
                    disabled={isChatLoading}
                    className="text-xs px-3 py-1.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] hover:bg-[#245A3A] hover:text-white hover:border-[#245A3A] text-[#39473A] transition-all text-left shadow-2xs"
                  >
                    💡 {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Messages */}
            {chatMessages.length > 0 && (
              <div className="space-y-3 pt-3 max-h-96 overflow-y-auto pr-1">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-2xl px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#245A3A] text-white rounded-br-xs shadow-2xs'
                          : 'bg-[#FAF9F3] border border-[#E0DDD0] text-[#1F2A20] rounded-bl-xs shadow-2xs whitespace-pre-line'
                      }`}
                    >
                      <div className="font-bold text-[11px] mb-1 opacity-80">
                        {msg.role === 'user' ? '🧑‍🌾 You (Farmer)' : '🌿 AI Agronomist'}
                      </div>
                      {msg.content}
                    </div>
                  </div>
                ))}

                {isChatLoading && (
                  <div className="flex items-center gap-2 text-xs text-[#5B6C5D] italic py-2">
                    <span className="animate-pulse">● ● ●</span>
                    <span>AI Agronomist is inspecting the image and formulating advice...</span>
                  </div>
                )}
              </div>
            )}

            {/* Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendFollowUp();
              }}
              className="flex items-center gap-2 pt-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your question (e.g. Can I mix this with urea? Is it safe for milking cattle?)..."
                disabled={isChatLoading}
                className="flex-1 text-xs sm:text-sm px-4 py-3 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
              />
              <button
                type="submit"
                disabled={isChatLoading || !chatInput.trim()}
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs ${
                  isChatLoading || !chatInput.trim()
                    ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    : 'bg-[#245A3A] hover:bg-[#1a442b] text-white'
                }`}
              >
                Send ❯
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* RECENT SCAN & DIAGNOSIS HISTORY FROM MONGODB                    */}
      {/* ============================================================== */}
      {scanHistory.length > 0 && (
        <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E0DDD0]">
            <h3 className="font-bold text-sm text-[#1F2A20] flex items-center gap-2">
              <span>🕒</span> Your Recent Field Diagnoses History
            </h3>
            <span className="text-xs text-[#5B6C5D]">
              {scanHistory.length} scan{scanHistory.length > 1 ? 's' : ''} saved in MongoDB
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {scanHistory.map((item) => (
              <div
                key={item._id}
                className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] hover:border-[#245A3A] transition-all space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1F2A20]">{item.crop}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.confidenceTier === 'CONFIRMED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.confidenceTier === 'DIFFERENTIAL'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.confidenceScore}% Certainty
                  </span>
                </div>
                <div className="font-semibold text-[#245A3A] line-clamp-1">
                  {item.diseaseName}
                </div>
                <div className="text-[11px] text-[#5B6C5D] flex items-center justify-between">
                  <span>Stage: {item.cropStage || 'General'}</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
