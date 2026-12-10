'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';

export default function FarmProfileForm({ initialProfile }) {
  const router = useRouter();
  const { t } = useTranslation();

  const getSnapshot = (p) => ({
    state: p?.state || '',
    district: p?.district || '',
    village: p?.village || '',
    farmArea: p?.farmArea ? String(p.farmArea) : '',
    farmAreaUnit: p?.farmAreaUnit || 'acre',
    soilType: p?.soilType || 'Alluvial',
    irrigationSource: p?.irrigationSource || 'Borewell / Tube well',
    farmingSeason: p?.farmingSeason || 'Kharif (Monsoon)',
    currentCrops: p?.currentCrops
      ? Array.isArray(p.currentCrops)
        ? p.currentCrops.join(', ')
        : p.currentCrops
      : '',
  });

  // Controlled form state initialized from Server Component prop (initialProfile)
  const [formData, setFormData] = useState(() => getSnapshot(initialProfile));
  const [savedSnapshot, setSavedSnapshot] = useState(() => getSnapshot(initialProfile));
  const [isExisting, setIsExisting] = useState(Boolean(initialProfile));
  const [justSaved, setJustSaved] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // useMemo caches isDirty so we only recompute when formData or savedSnapshot changes
  const isDirty = useMemo(() => {
    if (!isExisting) {
      return Boolean(
        formData.state.trim() ||
        formData.district.trim() ||
        formData.farmArea.trim() ||
        formData.village.trim() ||
        formData.currentCrops.trim()
      );
    }
    return (
      formData.state !== savedSnapshot.state ||
      formData.district !== savedSnapshot.district ||
      formData.village !== savedSnapshot.village ||
      formData.farmArea !== savedSnapshot.farmArea ||
      formData.farmAreaUnit !== savedSnapshot.farmAreaUnit ||
      formData.soilType !== savedSnapshot.soilType ||
      formData.irrigationSource !== savedSnapshot.irrigationSource ||
      formData.farmingSeason !== savedSnapshot.farmingSeason ||
      formData.currentCrops.trim() !== savedSnapshot.currentCrops.trim()
    );
  }, [formData, savedSnapshot, isExisting]);

  // Sync state if initialProfile changes from server revalidation
  useEffect(() => {
    if (initialProfile) {
      const snap = getSnapshot(initialProfile);
      setFormData(snap);
      setSavedSnapshot(snap);
      setIsExisting(true);
    }
  }, [initialProfile]);

  const indianStates = [
    'Andhra Pradesh',
    'Bihar',
    'Chhattisgarh',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Madhya Pradesh',
    'Maharashtra',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Tamil Nadu',
    'Telangana',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Other State / UT',
  ];

  const quickCrops = [
    { key: 'wheat', name: 'Wheat', label: t('farm.crops.wheat') || 'Wheat' },
    { key: 'paddy', name: 'Paddy', label: t('farm.crops.paddy') || 'Paddy' },
    { key: 'cotton', name: 'Cotton', label: t('farm.crops.cotton') || 'Cotton' },
    { key: 'mustard', name: 'Mustard', label: t('farm.crops.mustard') || 'Mustard' },
    { key: 'sugarcane', name: 'Sugarcane', label: t('farm.crops.sugarcane') || 'Sugarcane' },
    { key: 'maize', name: 'Maize', label: t('farm.crops.maize') || 'Maize' },
    { key: 'gram', name: 'Gram', label: t('farm.crops.gram') || 'Gram' },
    { key: 'soybean', name: 'Soybean', label: t('farm.crops.soybean') || 'Soybean' },
    { key: 'potato', name: 'Potato', label: t('farm.crops.potato') || 'Potato' },
    { key: 'tomato', name: 'Tomato', label: t('farm.crops.tomato') || 'Tomato' },
    { key: 'onion', name: 'Onion', label: t('farm.crops.onion') || 'Onion' },
  ];

  const handleCropBadgeClick = (cropName) => {
    const existing = formData.currentCrops
      ? formData.currentCrops.split(',').map((c) => c.trim()).filter(Boolean)
      : [];

    if (existing.some((c) => c.toLowerCase() === cropName.toLowerCase())) {
      const filtered = existing.filter((c) => c.toLowerCase() !== cropName.toLowerCase());
      setFormData((prev) => ({ ...prev, currentCrops: filtered.join(', ') }));
    } else {
      existing.push(cropName);
      setFormData((prev) => ({ ...prev, currentCrops: existing.join(', ') }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage(null);
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = {};
    if (!formData.state.trim()) validationErrors.state = 'State is required';
    if (!formData.district.trim()) validationErrors.district = 'District is required';

    const areaNum = parseFloat(formData.farmArea);
    if (isNaN(areaNum) || areaNum <= 0 || areaNum > 10000) {
      validationErrors.farmArea = 'Enter a valid area between 0.1 and 10,000';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setErrorMessage('Please fill in the required fields highlighted in red above.');
      // Smooth scroll to the first error element
      setTimeout(() => {
        const firstErrorEl = document.querySelector('.border-red-500');
        firstErrorEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }

    setIsLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/farm-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: formData.state,
          district: formData.district,
          village: formData.village,
          farmArea: parseFloat(formData.farmArea),
          farmAreaUnit: formData.farmAreaUnit,
          soilType: formData.soilType,
          irrigationSource: formData.irrigationSource,
          farmingSeason: formData.farmingSeason,
          currentCrops: formData.currentCrops,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || t('farm.saveError') || 'Failed to save farm profile.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage(t('farm.saveSuccess') || 'Farm profile saved successfully!');
      setSavedSnapshot({ ...formData });
      setIsExisting(true);
      setJustSaved(true);
      setIsLoading(false);

      router.refresh();

      // Keep the confirmation active for 4 seconds
      setTimeout(() => {
        setJustSaved(false);
      }, 4000);
    } catch (err) {
      console.error('Save Farm Profile Error:', err);
      setErrorMessage(t('farm.saveError') || 'Failed to save farm profile. Please check your connection.');
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Top Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5 animate-in fade-in duration-150">
          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
            ✓
          </span>
          <p className="text-sm font-medium">{successMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-2.5 animate-in fade-in duration-150">
          <span className="text-base shrink-0">⚠️</span>
          <p className="text-sm font-medium">{errorMessage}</p>
        </div>
      )}

      {/* Section 1: Location Details */}
      <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
        <div className="border-b border-[#E0DDD0] pb-3">
          <h2 className="text-base font-bold text-[#1F2A20] flex items-center gap-2">
            <span>📍</span> {t('farm.sectionLocation') || '1. Location Details'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* State */}
          <div className="space-y-1.5">
            <label htmlFor="state" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.state') || 'State'} <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <select
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                className={`w-full min-h-[46px] px-3.5 rounded-xl border bg-white text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none ${
                  errors.state ? 'border-red-500 bg-red-50/20' : 'border-[#E0DDD0]'
                }`}
              >
                <option value="">-- {t('farm.state') || 'Select State'} --</option>
                {indianStates.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </div>
            </div>
            {errors.state && <p className="text-xs text-red-700 font-medium">{errors.state}</p>}
          </div>

          {/* District */}
          <div className="space-y-1.5">
            <label htmlFor="district" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.district') || 'District'} <span className="text-red-700">*</span>
            </label>
            <input
              id="district"
              name="district"
              type="text"
              value={formData.district}
              onChange={handleChange}
              placeholder="e.g. Ludhiana, Khanna"
              className={`w-full min-h-[46px] px-3.5 rounded-xl border bg-white text-sm text-[#1F2A20] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#245A3A] ${
                errors.district ? 'border-red-500 bg-red-50/20' : 'border-[#E0DDD0]'
              }`}
            />
            {errors.district && (
              <p className="text-xs text-red-700 font-medium">{errors.district}</p>
            )}
          </div>

          {/* Village / Town */}
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
            <label htmlFor="village" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.village') || 'Village / Town'} <span className="text-[#5B6C5D] font-normal">({t('common.optional') || 'Optional'})</span>
            </label>
            <input
              id="village"
              name="village"
              type="text"
              value={formData.village}
              onChange={handleChange}
              placeholder="e.g. Samrala"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Land & Soil Parameters */}
      <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
        <div className="border-b border-[#E0DDD0] pb-3">
          <h2 className="text-base font-bold text-[#1F2A20] flex items-center gap-2">
            <span>🌾</span> {t('farm.sectionLand') || t('farm.sectionLandSoil') || '2. Land & Soil Parameters'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Farm Area */}
          <div className="space-y-1.5">
            <label htmlFor="farmArea" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.farmArea') || 'Total Cultivable Area'} <span className="text-red-700">*</span>
            </label>
            <input
              id="farmArea"
              name="farmArea"
              type="number"
              step="0.1"
              min="0.1"
              max="10000"
              value={formData.farmArea}
              onChange={handleChange}
              placeholder="e.g. 8.5"
              className={`w-full min-h-[46px] px-3.5 rounded-xl border bg-white text-sm text-[#1F2A20] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#245A3A] ${
                errors.farmArea ? 'border-red-500 bg-red-50/20' : 'border-[#E0DDD0]'
              }`}
            />
            {errors.farmArea && (
              <p className="text-xs text-red-700 font-medium">{errors.farmArea}</p>
            )}
          </div>

          {/* Farm Area Unit */}
          <div className="space-y-1.5">
            <label htmlFor="farmAreaUnit" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.unit') || t('farm.farmAreaUnit') || 'Unit'} <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <select
                id="farmAreaUnit"
                name="farmAreaUnit"
                value={formData.farmAreaUnit}
                onChange={handleChange}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none"
              >
                <option value="acre">{t('common.acres') || 'Acres'}</option>
                <option value="hectare">{t('common.hectares') || 'Hectares'}</option>
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </div>
            </div>
          </div>

          {/* Soil Type */}
          <div className="space-y-1.5">
            <label htmlFor="soilType" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.soilType') || 'Soil Classification'} <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <select
                id="soilType"
                name="soilType"
                value={formData.soilType}
                onChange={handleChange}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none"
              >
                <option value="Alluvial">{t('farm.soils.alluvial') || t('farm.soilTypes.alluvial') || 'Alluvial Soil'}</option>
                <option value="Black (Regur)">{t('farm.soils.black') || t('farm.soilTypes.black') || 'Black (Regur) Soil'}</option>
                <option value="Red & Yellow">{t('farm.soils.red') || t('farm.soilTypes.red') || 'Red & Yellow Soil'}</option>
                <option value="Laterite">{t('farm.soils.laterite') || t('farm.soilTypes.laterite') || 'Laterite Soil'}</option>
                <option value="Sandy / Desert">{t('farm.soils.sandy') || t('farm.soilTypes.sandy') || 'Sandy / Desert Soil'}</option>
                <option value="Clayey">{t('farm.soils.clayey') || t('farm.soilTypes.clayey') || 'Clayey Soil'}</option>
                <option value="Loamy">{t('farm.soils.loamy') || t('farm.soilTypes.loamy') || 'Loamy Soil'}</option>
                <option value="Other">{t('farm.soils.other') || t('farm.soilTypes.other') || 'Other Soil Type'}</option>
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </div>
            </div>
          </div>

          {/* Primary Irrigation Source */}
          <div className="space-y-1.5">
            <label htmlFor="irrigationSource" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.irrigationSource') || 'Primary Irrigation Source'} <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <select
                id="irrigationSource"
                name="irrigationSource"
                value={formData.irrigationSource}
                onChange={handleChange}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none"
              >
                <option value="Borewell / Tube well">{t('farm.irrigations.borewell') || t('farm.irrigation.borewell') || 'Borewell / Tube well'}</option>
                <option value="Canal">{t('farm.irrigations.canal') || t('farm.irrigation.canal') || 'Canal'}</option>
                <option value="Rainfed">{t('farm.irrigations.rainfed') || t('farm.irrigation.rainfed') || 'Rainfed'}</option>
                <option value="Drip / Sprinkler">{t('farm.irrigations.drip') || t('farm.irrigation.drip') || 'Drip / Sprinkler'}</option>
                <option value="River / Pond">{t('farm.irrigations.river') || t('farm.irrigation.river') || 'River / Pond'}</option>
                <option value="Other">{t('farm.irrigations.other') || t('farm.irrigation.other') || 'Other'}</option>
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Irrigation & Season */}
      <div className="bg-white p-6 rounded-2xl border border-[#E0DDD0] shadow-xs space-y-4">
        <div className="border-b border-[#E0DDD0] pb-3">
          <h2 className="text-base font-bold text-[#1F2A20] flex items-center gap-2">
            <span>🌱</span> {t('farm.sectionWater') || t('farm.sectionIrrigationSeason') || '3. Irrigation & Season'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Farming Season */}
          <div className="space-y-1.5">
            <label htmlFor="farmingSeason" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.farmingSeason') || 'Current / Primary Farming Season'} <span className="text-red-700">*</span>
            </label>
            <div className="relative">
              <select
                id="farmingSeason"
                name="farmingSeason"
                value={formData.farmingSeason}
                onChange={handleChange}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none"
              >
                <option value="Rabi (Winter)">{t('farm.seasons.rabi') || 'Rabi (Winter)'} — Wheat, Mustard, Gram</option>
                <option value="Kharif (Monsoon)">{t('farm.seasons.kharif') || 'Kharif (Monsoon)'} — Paddy, Cotton, Maize</option>
                <option value="Zaid (Summer)">{t('farm.seasons.zaid') || 'Zaid (Summer)'} — Vegetables, Pulses</option>
                <option value="Year-round">{t('farm.seasons.yearRound') || 'Year-round'}</option>
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                ▼
              </div>
            </div>
          </div>

          {/* Current Crops Input */}
          <div className="space-y-1.5">
            <label htmlFor="currentCrops" className="block text-xs font-semibold text-[#1F2A20]">
              {t('farm.sectionCrops') || t('farm.currentCrops') || '4. Crops Currently Grown'}
            </label>
            <input
              id="currentCrops"
              name="currentCrops"
              type="text"
              value={formData.currentCrops}
              onChange={handleChange}
              placeholder="e.g. Wheat, Mustard, Paddy"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E0DDD0] bg-white text-sm text-[#1F2A20] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            />
          </div>
        </div>

        {/* Quick Tag Selector */}
        <div className="space-y-2 pt-2">
          <p className="text-xs text-[#5B6C5D]">
            {t('farm.cropsDesc') || 'Click quick-tags to select or enter custom crop names separated by commas.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {quickCrops.map((crop) => {
              const isSelected = formData.currentCrops
                ?.split(',')
                .map((c) => c.trim().toLowerCase())
                .includes(crop.name.toLowerCase());

              return (
                <button
                  type="button"
                  key={crop.key}
                  onClick={() => handleCropBadgeClick(crop.name)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#245A3A] text-white border-[#245A3A] font-semibold shadow-2xs'
                      : 'bg-[#FAF9F3] text-[#39473A] border-[#E0DDD0] hover:border-[#245A3A]'
                  }`}
                >
                  {isSelected ? `✓ ${crop.label}` : `+ ${crop.label}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Confirmation Banner Directly Above Action Bar */}
      {justSaved && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm font-bold shrink-0 shadow-2xs">
              ✓
            </span>
            <div>
              <p className="text-sm font-bold text-emerald-900">
                Farm Profile Saved &amp; Activated!
              </p>
              <p className="text-xs text-emerald-800">
                Your Punjab location, {formData.soilType} soil, and crop records are securely stored in MongoDB and now dynamically power your dashboard advisories.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
            <Link
              href="/crop-suggestions"
              className="px-3.5 py-2 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-semibold transition-colors shadow-2xs"
            >
              Crop Advisory →
            </Link>
            <Link
              href="/mandi-prices"
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E0DDD0] hover:bg-[#FAF9F3] text-xs font-semibold text-[#1F2A20] transition-colors shadow-2xs"
            >
              Mandi Prices →
            </Link>
          </div>
        </div>
      )}

      {/* Submit Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        {justSaved ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={true}
              className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl font-bold text-sm bg-emerald-600 text-white flex items-center justify-center gap-2 shadow-md ring-2 ring-emerald-300 cursor-default"
            >
              <span className="text-base font-bold">✓</span>
              <span>Changes Saved Successfully!</span>
            </button>
          </div>
        ) : isExisting && !isDirty ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              disabled={true}
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl font-semibold text-sm bg-emerald-50 text-emerald-900 border-2 border-emerald-300 flex items-center justify-center gap-2.5 cursor-default shadow-xs"
            >
              <span className="text-base font-bold text-emerald-600">✓</span>
              <span>Farm Profile Up to Date</span>
            </button>
            <span className="text-xs text-[#5B6C5D] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>All changes saved (Edit any field to enable update)</span>
            </span>
          </div>
        ) : isExisting && isDirty ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl font-bold text-sm bg-[#245A3A] hover:bg-[#1a442b] text-white flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all ring-2 ring-[#245A3A]/20"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>{t('common.saving') || 'Saving...'}</span>
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Update Farm Profile</span>
                </>
              )}
            </button>
            <span className="text-xs text-amber-800 font-semibold flex items-center gap-1.5 animate-pulse">
              <span>●</span>
              <span>You have unsaved edits</span>
            </span>
          </div>
        ) : (
          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl font-bold text-sm bg-[#245A3A] hover:bg-[#1a442b] text-white flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>{t('common.saving') || 'Saving...'}</span>
              </>
            ) : (
              <>
                <span>💾</span>
                <span>{t('common.saveFarmProfile') || 'Save Farm Profile'}</span>
              </>
            )}
          </button>
        )}

        <p className="text-xs text-[#5B6C5D] text-center sm:text-right flex items-center gap-1.5">
          <span>🔒</span> {t('dashboard.verifiedAccount') || 'Verified Farmer Profile Linked to MongoDB'}
        </p>
      </div>
    </form>
  );
}
