'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/i18n/LanguageContext';
import LanguageSelector from '@/components/common/LanguageSelector';
import LogoutButton from '@/components/common/LogoutButton';
import { formatDate } from '@/lib/utils';
import { speakInLanguage } from '@/lib/speech';
import {
  DEFAULT_PREFS,
  getPreferences,
  savePreferences,
  applyDisplayPreferences,
} from '@/lib/preferences';

const SOIL_TYPES = [
  'Alluvial',
  'Black (Regur)',
  'Red & Yellow',
  'Laterite',
  'Sandy / Desert',
  'Clayey',
  'Loamy',
  'Other',
];

const IRRIGATION_SOURCES = [
  'Canal',
  'Borewell / Tube well',
  'Rainfed',
  'Drip / Sprinkler',
  'River / Pond',
  'Other',
];

const FARMING_SEASONS = [
  'Kharif (Monsoon)',
  'Rabi (Winter)',
  'Zaid (Summer)',
  'Year-round',
];

const TAB_CONFIG = [
  { id: 'profile', labelKey: 'settings.tabs.profile', icon: '👤' },
  { id: 'farm', labelKey: 'settings.tabs.farm', icon: '🌱' },
  { id: 'language', labelKey: 'settings.tabs.language', icon: '🌐' },
  { id: 'display', labelKey: 'settings.tabs.display', icon: '👁️' },
  { id: 'units', labelKey: 'settings.tabs.units', icon: '⚖️' },
  { id: 'notifications', labelKey: 'settings.tabs.notifications', icon: '🔔' },
  { id: 'security', labelKey: 'settings.tabs.security', icon: '🛡️' },
];

export default function ProfileContent({ user, farmProfile }) {
  const router = useRouter();
  const { t, language, speechLang } = useLanguage();

  const [activeTab, setActiveTab] = useState('profile');
  const [toast, setToast] = useState(null);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);

  useEffect(() => {
    setPrefs(getPreferences());
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const updatePref = (partial, toastMsg = null) => {
    const next = savePreferences(partial);
    setPrefs(next);
    if (toastMsg) showToast('success', toastMsg);
  };

  // 1. Profile Form State
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (res.ok) {
        showToast('success', t('settings.profileSavedToast'));
        router.refresh();
      } else {
        showToast('error', json.error || 'Failed to update profile.');
      }
    } catch {
      showToast('error', 'Network error while saving profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // 2. My Farm & Crops Form State
  const [farmForm, setFarmForm] = useState({
    state: farmProfile?.state || '',
    district: farmProfile?.district || '',
    village: farmProfile?.village || '',
    farmArea: farmProfile?.farmArea ? String(farmProfile.farmArea) : '',
    farmAreaUnit: farmProfile?.farmAreaUnit || 'acre',
    soilType: farmProfile?.soilType || 'Alluvial',
    irrigationSource: farmProfile?.irrigationSource || 'Borewell / Tube well',
    farmingSeason: farmProfile?.farmingSeason || 'Rabi (Winter)',
    currentCrops: Array.isArray(farmProfile?.currentCrops)
      ? farmProfile.currentCrops.join(', ')
      : '',
  });
  const [isSavingFarm, setIsSavingFarm] = useState(false);

  const handleSaveFarm = async (e) => {
    e.preventDefault();
    setIsSavingFarm(true);
    try {
      const res = await fetch('/api/farm-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...farmForm,
          farmArea: parseFloat(farmForm.farmArea),
          currentCrops: farmForm.currentCrops
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        showToast('success', t('settings.farmSavedToast'));
        router.refresh();
      } else {
        showToast('error', json.error || 'Failed to save farm profile.');
      }
    } catch {
      showToast('error', 'Network error while saving farm profile.');
    } finally {
      setIsSavingFarm(false);
    }
  };

  // 3. Language & Voice Test
  const [isTestingVoice, setIsTestingVoice] = useState(false);

  const handleTestVoice = () => {
    const sampleText =
      language === 'pa'
        ? 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਕ੍ਰਿਸ਼ੀ ਮਿੱਤਰ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ।'
        : language === 'hi'
        ? 'नमस्ते! कृषि मित्र में आपका स्वागत है।'
        : 'Namaste! Welcome to KrishiMitra voice assistant.';
    speakInLanguage(sampleText, language, {
      onStart: () => setIsTestingVoice(true),
      onEnd: () => setIsTestingVoice(false),
      onError: () => {
        setIsTestingVoice(false);
        showToast('error', 'Speech synthesis is unavailable or disabled.');
      },
    });
  };

  // 6. Notifications State
  const [notifications, setNotifications] = useState({
    dailyBulletins: true,
    priceAlerts: true,
    cropStageReminders: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('km_notifications');
      if (saved) setNotifications(JSON.parse(saved));
    } catch {}
  }, []);

  const toggleNotification = (key) => {
    setNotifications((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('km_notifications', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // 7. Security & Data Actions
  const handleExportFarmSummary = () => {
    const summary = {
      exportedAt: new Date().toISOString(),
      farmer: {
        fullName: profileForm.fullName,
        phone: profileForm.phone,
        email: profileForm.email,
      },
      farm: {
        state: farmForm.state,
        district: farmForm.district,
        village: farmForm.village,
        farmArea: farmForm.farmArea,
        farmAreaUnit: farmForm.farmAreaUnit,
        soilType: farmForm.soilType,
        irrigationSource: farmForm.irrigationSource,
        farmingSeason: farmForm.farmingSeason,
        savedCrops: farmForm.currentCrops.split(',').map((c) => c.trim()).filter(Boolean),
      },
      preferences: prefs,
    };

    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krishimitra-farm-summary-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', t('settings.exportedToast'));
  };

  const handleClearAppCache = () => {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('km_') && k !== 'km_language') {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      setPrefs({ ...DEFAULT_PREFS });
      applyDisplayPreferences(DEFAULT_PREFS);
      showToast('success', t('settings.cacheClearedToast'));
    } catch {
      showToast('error', 'Unable to clear cache.');
    }
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E0DDD0]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
            {t('settings.pageTitle')}
          </h1>
        </div>

        {toast && (
          <div
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border shadow-xs ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {toast.type === 'success' ? '✓ ' : '⚠️ '}
            {toast.message}
          </div>
        )}
      </div>

      {/* Two-Column Settings Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Navigation Tabs (7 Clean Sections) */}
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-6">
          <nav
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 bg-white p-2 rounded-2xl border border-[#E0DDD0] shadow-xs"
            aria-label="Settings Sections"
          >
            {TAB_CONFIG.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#245A3A] text-white shadow-xs'
                      : 'text-[#39473A] hover:bg-[#FAF9F3] hover:text-[#245A3A]'
                  }`}
                >
                  <span className="text-base">{tab.icon}</span>
                  <span>{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Active Form Panel */}
        <div className="flex-1 w-full bg-white rounded-2xl border border-[#E0DDD0] shadow-xs p-6 sm:p-8">
          {/* TAB 1: Profile */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E0DDD0]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#245A3A] text-white flex items-center justify-center font-extrabold text-xl">
                    {profileForm.fullName ? profileForm.fullName.charAt(0).toUpperCase() : 'K'}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#1F2A20]">
                      {t('settings.farmerProfileHeading')}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-[#5B6C5D]">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        {user?.role === 'admin' ? t('settings.adminBadge') : t('settings.verifiedFarmer')}
                      </span>
                      <span>{t('settings.memberSince')} {formatDate(user?.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.fullName')}</label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.phone')}</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.email')}</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E0DDD0] flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-6 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-sm font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSavingProfile ? t('common.saving') : t('settings.saveProfile')}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: My Farm & Crops */}
          {activeTab === 'farm' && (
            <form onSubmit={handleSaveFarm} className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.farm')}</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.state')}</label>
                  <input
                    type="text"
                    required
                    value={farmForm.state}
                    onChange={(e) => setFarmForm({ ...farmForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.district')}</label>
                  <input
                    type="text"
                    required
                    value={farmForm.district}
                    onChange={(e) => setFarmForm({ ...farmForm, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.village')}</label>
                  <input
                    type="text"
                    value={farmForm.village}
                    onChange={(e) => setFarmForm({ ...farmForm, village: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.farmSize')}</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={farmForm.farmArea}
                      onChange={(e) => setFarmForm({ ...farmForm, farmArea: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                    />
                    <select
                      value={farmForm.farmAreaUnit}
                      onChange={(e) => setFarmForm({ ...farmForm, farmAreaUnit: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-bold text-[#1F2A20] outline-none"
                    >
                      <option value="acre">{t('common.acres')}</option>
                      <option value="hectare">{t('common.hectares')}</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.soilType')}</label>
                  <select
                    value={farmForm.soilType}
                    onChange={(e) => setFarmForm({ ...farmForm, soilType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] outline-none"
                  >
                    {SOIL_TYPES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.irrigationSource')}</label>
                  <select
                    value={farmForm.irrigationSource}
                    onChange={(e) => setFarmForm({ ...farmForm, irrigationSource: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] outline-none"
                  >
                    {IRRIGATION_SOURCES.map((ir) => (
                      <option key={ir} value={ir}>{ir}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">{t('settings.farmingSeason')}</label>
                  <select
                    value={farmForm.farmingSeason}
                    onChange={(e) => setFarmForm({ ...farmForm, farmingSeason: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] outline-none"
                  >
                    {FARMING_SEASONS.map((fs) => (
                      <option key={fs} value={fs}>{fs}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-bold text-[#39473A]">
                    {t('settings.savedCrops')}
                  </label>
                  <input
                    type="text"
                    value={farmForm.currentCrops}
                    onChange={(e) => setFarmForm({ ...farmForm, currentCrops: e.target.value })}
                    placeholder={t('settings.savedCropsPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E0DDD0] flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingFarm}
                  className="px-6 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-sm font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSavingFarm ? t('common.saving') : t('settings.saveFarmCrops')}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Language & Voice */}
          {activeTab === 'language' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.language')}</h2>
              </div>

              <div className="space-y-3">
                <span className="text-xs font-bold text-[#39473A] block">{t('settings.portalLanguage')}</span>
                <LanguageSelector variant="cards" />
              </div>

              {/* Voice Enable + Speed + Test */}
              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1F2A20]">
                      🔊 {t('settings.voiceTitle')}
                    </h3>
                    <p className="text-xs text-[#5B6C5D]">
                      {t('settings.voiceDesc', { lang: speechLang })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleTestVoice}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4F3E8] border border-[#E0DDD0] text-xs font-bold text-[#245A3A] cursor-pointer"
                    >
                      {isTestingVoice ? t('settings.speaking') : `🔊 ${t('settings.testVoice')}`}
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.voiceEnabled}
                      onClick={() => updatePref({ voiceEnabled: !prefs.voiceEnabled })}
                      className={`w-12 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                        prefs.voiceEnabled ? 'bg-[#245A3A]' : 'bg-stone-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          prefs.voiceEnabled ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Voice Speed */}
                <div className="pt-3 border-t border-[#E0DDD0] flex items-center justify-between flex-wrap gap-3">
                  <span className="text-xs font-bold text-[#39473A]">{t('settings.voiceSpeed')}</span>
                  <div className="inline-flex p-1 rounded-xl bg-white border border-[#E0DDD0]">
                    {[
                      { id: 'slow', label: t('settings.speedSlow') },
                      { id: 'normal', label: t('settings.speedNormal') },
                    ].map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => updatePref({ voiceSpeed: sp.id })}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          prefs.voiceSpeed === sp.id
                            ? 'bg-[#245A3A] text-white'
                            : 'text-[#39473A] hover:bg-[#FAF9F3]'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Display & Readability */}
          {activeTab === 'display' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.display')}</h2>
              </div>

              {/* Text Size */}
              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1F2A20]">{t('settings.textSize')}</h3>
                  <p className="text-xs text-[#5B6C5D]">{t('settings.textSizeDesc')}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'standard', label: t('settings.textStandard'), desc: t('settings.textStandardDesc') },
                    { id: 'large', label: t('settings.textLarge'), desc: t('settings.textLargeDesc') },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePref({ textSize: opt.id })}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        prefs.textSize === opt.id
                          ? 'bg-white border-[#245A3A] ring-2 ring-[#245A3A]/25'
                          : 'bg-white/70 border-[#E0DDD0] hover:bg-white'
                      }`}
                    >
                      <div className="font-extrabold text-sm text-[#1F2A20]">{opt.label}</div>
                      <div className="text-xs text-[#5B6C5D] mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Screen Mode */}
              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1F2A20]">{t('settings.screenMode')}</h3>
                  <p className="text-xs text-[#5B6C5D]">{t('settings.screenModeDesc')}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'daylight', label: t('settings.modeDaylight'), desc: t('settings.modeDaylightDesc') },
                    { id: 'high-contrast', label: t('settings.modeContrast'), desc: t('settings.modeContrastDesc') },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePref({ screenMode: opt.id })}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        prefs.screenMode === opt.id
                          ? 'bg-white border-[#245A3A] ring-2 ring-[#245A3A]/25'
                          : 'bg-white/70 border-[#E0DDD0] hover:bg-white'
                      }`}
                    >
                      <div className="font-extrabold text-sm text-[#1F2A20]">{opt.label}</div>
                      <div className="text-xs text-[#5B6C5D] mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Units & Selling Defaults */}
          {activeTab === 'units' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.units')}</h2>
              </div>

              {/* Primary Weight Unit */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#39473A]">{t('settings.primaryWeightUnit')}</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'quintal', label: t('settings.unitQuintal') },
                    { id: 'kg', label: t('settings.unitKg') },
                    { id: 'mann', label: t('settings.unitMann') },
                  ].map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => updatePref({ weightUnit: u.id })}
                      className={`p-3.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        prefs.weightUnit === u.id
                          ? 'bg-[#245A3A] text-white border-[#245A3A]'
                          : 'bg-[#FAF9F3] text-[#1F2A20] border-[#E0DDD0] hover:bg-[#F4F3E8]'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Land Unit */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#39473A]">{t('settings.preferredLandUnit')}</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'acre', label: t('units.acres') },
                    { id: 'hectare', label: t('units.hectares') },
                    { id: 'bigha', label: t('units.bigha') },
                  ].map((lu) => (
                    <button
                      key={lu.id}
                      type="button"
                      onClick={() => updatePref({ landUnit: lu.id })}
                      className={`p-3.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        prefs.landUnit === lu.id
                          ? 'bg-[#245A3A] text-white border-[#245A3A]'
                          : 'bg-[#FAF9F3] text-[#1F2A20] border-[#E0DDD0] hover:bg-[#F4F3E8]'
                      }`}
                    >
                      {lu.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Default Tractor/Tempo Cost */}
              <div className="p-4 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label htmlFor="default-transport" className="text-sm font-extrabold text-[#1F2A20] block">
                    {t('settings.transportCostLabel')}
                  </label>
                  <p className="text-xs text-[#5B6C5D]">{t('settings.transportCostDesc')}</p>
                </div>
                <input
                  id="default-transport"
                  type="number"
                  min="0"
                  max="500"
                  value={prefs.defaultTransportRate}
                  onChange={(e) =>
                    updatePref({ defaultTransportRate: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-28 px-3.5 py-2 rounded-xl border border-[#D5D2C2] bg-white text-sm font-extrabold text-[#1F2A20] text-center"
                />
              </div>
            </div>
          )}

          {/* TAB 6: Notifications & Alerts */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.notifications')}</h2>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'dailyBulletins',
                    title: t('settings.notifDailyTitle'),
                    desc: t('settings.notifDailyDesc'),
                  },
                  {
                    key: 'priceAlerts',
                    title: t('settings.notifAlertTitle'),
                    desc: t('settings.notifAlertDesc'),
                  },
                  {
                    key: 'cropStageReminders',
                    title: t('settings.notifStageTitle'),
                    desc: t('settings.notifStageDesc'),
                  },
                ].map((item) => {
                  const enabled = notifications[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-4 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] flex items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="text-sm font-bold text-[#1F2A20]">{item.title}</h3>
                        <p className="text-xs text-[#5B6C5D]">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => toggleNotification(item.key)}
                        className={`w-12 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                          enabled ? 'bg-[#245A3A]' : 'bg-stone-300'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 7: Security & Data */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">{t('settings.tabs.security')}</h2>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">{t('settings.accountStatus')}</span>
                  <span className="font-bold text-emerald-800">{t('settings.activeSession')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">{t('settings.accountId')}</span>
                  <span className="font-mono text-xs text-[#1F2A20]">{user?._id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">{t('settings.memberSince')}</span>
                  <span className="font-semibold text-[#1F2A20]">{formatDate(user?.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportFarmSummary}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF9F3] border border-[#E0DDD0] text-xs sm:text-sm font-bold text-[#245A3A] cursor-pointer"
                >
                  📥 {t('settings.exportSummary')}
                </button>

                <button
                  type="button"
                  onClick={handleClearAppCache}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 cursor-pointer"
                >
                  🧹 {t('settings.clearCache')}
                </button>
              </div>

              <div className="pt-4 border-t border-[#E0DDD0]">
                <LogoutButton />
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
