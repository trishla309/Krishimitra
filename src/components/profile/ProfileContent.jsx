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

const TABS = [
  { id: 'profile', label: 'Profile', icon: '👤' },
  { id: 'farm', label: 'My Farm & Crops', icon: '🌱' },
  { id: 'language', label: 'Language & Voice', icon: '🌐' },
  { id: 'display', label: 'Display & Readability', icon: '👁️' },
  { id: 'units', label: 'Units & Selling Defaults', icon: '⚖️' },
  { id: 'notifications', label: 'Notifications & Alerts', icon: '🔔' },
  { id: 'security', label: 'Security & Data', icon: '🛡️' },
];

export default function ProfileContent({ user, farmProfile }) {
  const router = useRouter();
  const { language, speechLang } = useLanguage();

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
        showToast('success', 'Profile updated successfully.');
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
        showToast('success', 'Farm & crop details saved.');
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
    showToast('success', 'Farm summary exported.');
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
      showToast('success', 'App cache and display preferences reset.');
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
            Account &amp; Settings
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
            {TABS.map((tab) => {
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
                  <span>{tab.label}</span>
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
                    <h2 className="text-lg font-extrabold text-[#1F2A20]">Farmer Profile</h2>
                    <div className="flex items-center gap-2 text-xs text-[#5B6C5D]">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        {user?.role === 'admin' ? 'Admin' : 'Verified Farmer'}
                      </span>
                      <span>Member since {formatDate(user?.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-bold text-[#39473A]">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">Mobile Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">Email Address</label>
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
                  {isSavingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: My Farm & Crops */}
          {activeTab === 'farm' && (
            <form onSubmit={handleSaveFarm} className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">My Farm &amp; Crops</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">State</label>
                  <input
                    type="text"
                    required
                    value={farmForm.state}
                    onChange={(e) => setFarmForm({ ...farmForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">District</label>
                  <input
                    type="text"
                    required
                    value={farmForm.district}
                    onChange={(e) => setFarmForm({ ...farmForm, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">Village / Town</label>
                  <input
                    type="text"
                    value={farmForm.village}
                    onChange={(e) => setFarmForm({ ...farmForm, village: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5D2C2] bg-[#FAF9F3] text-sm font-medium text-[#1F2A20] focus:ring-2 focus:ring-[#245A3A] outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">Farm Size</label>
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
                      <option value="acre">Acres</option>
                      <option value="hectare">Hectares</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#39473A]">Soil Type</label>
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
                  <label className="block text-xs font-bold text-[#39473A]">Irrigation Source</label>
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
                  <label className="block text-xs font-bold text-[#39473A]">Farming Season</label>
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
                    Saved Crops (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={farmForm.currentCrops}
                    onChange={(e) => setFarmForm({ ...farmForm, currentCrops: e.target.value })}
                    placeholder="e.g. Wheat, Mustard, Potato"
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
                  {isSavingFarm ? 'Saving...' : 'Save Farm & Crops'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Language & Voice */}
          {activeTab === 'language' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E0DDD0]">
                <h2 className="text-lg font-extrabold text-[#1F2A20]">Language &amp; Voice</h2>
              </div>

              <div className="space-y-3">
                <span className="text-xs font-bold text-[#39473A] block">Portal Language</span>
                <LanguageSelector variant="cards" />
              </div>

              {/* Voice Enable + Speed + Test */}
              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1F2A20]">
                      🔊 Voice Read-Aloud (Listen Buttons)
                    </h3>
                    <p className="text-xs text-[#5B6C5D]">
                      Speaks mandi rates and crop timelines in your selected language ({speechLang}).
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleTestVoice}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4F3E8] border border-[#E0DDD0] text-xs font-bold text-[#245A3A] cursor-pointer"
                    >
                      {isTestingVoice ? 'Speaking...' : '🔊 Test Voice'}
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.voiceEnabled}
                      onClick={() =>
                        updatePref(
                          { voiceEnabled: !prefs.voiceEnabled },
                          !prefs.voiceEnabled ? 'Voice Read-Aloud enabled.' : 'Voice Read-Aloud disabled.'
                        )
                      }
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
                  <span className="text-xs font-bold text-[#39473A]">Voice Speed</span>
                  <div className="inline-flex p-1 rounded-xl bg-white border border-[#E0DDD0]">
                    {[
                      { id: 'slow', label: 'Slow (Clear)' },
                      { id: 'normal', label: 'Normal' },
                    ].map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => updatePref({ voiceSpeed: sp.id }, `Voice speed set to ${sp.label}.`)}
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
                <h2 className="text-lg font-extrabold text-[#1F2A20]">Display &amp; Readability</h2>
              </div>

              {/* Text Size */}
              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1F2A20]">Text Size</h3>
                  <p className="text-xs text-[#5B6C5D]">Increase font size across the portal for easier reading.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'standard', label: 'Standard Text', desc: 'Default compact view' },
                    { id: 'large', label: 'Large Text (Easy Read)', desc: 'Bigger numbers & labels' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePref({ textSize: opt.id }, `Text size set to ${opt.label}.`)}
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
                  <h3 className="text-sm font-extrabold text-[#1F2A20]">Screen Mode</h3>
                  <p className="text-xs text-[#5B6C5D]">Switch to High Contrast for bright outdoor sunlight visibility.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'daylight', label: 'Warm Daylight (Default)', desc: 'Soft cream background' },
                    { id: 'high-contrast', label: 'High Contrast (Outdoor Sunlight)', desc: 'Crisp white & dark borders' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePref({ screenMode: opt.id }, `Screen mode set to ${opt.label}.`)}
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
                <h2 className="text-lg font-extrabold text-[#1F2A20]">Units &amp; Selling Defaults</h2>
              </div>

              {/* Primary Weight Unit */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#39473A]">Primary Weight Unit</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'quintal', label: 'Quintal (100 kg)' },
                    { id: 'kg', label: 'Kilogram (kg)' },
                    { id: 'mann', label: 'Mann (40 kg)' },
                  ].map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => updatePref({ weightUnit: u.id }, `Weight unit set to ${u.label}.`)}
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
                <label className="block text-xs font-bold text-[#39473A]">Preferred Land Unit</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'acre', label: 'Acres' },
                    { id: 'hectare', label: 'Hectares' },
                    { id: 'bigha', label: 'Bigha' },
                  ].map((lu) => (
                    <button
                      key={lu.id}
                      type="button"
                      onClick={() => updatePref({ landUnit: lu.id }, `Land unit set to ${lu.label}.`)}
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
                    Default Tractor / Tempo Cost (₹ / km)
                  </label>
                  <p className="text-xs text-[#5B6C5D]">Pre-fills your transport cost on Best Mandi Near Me.</p>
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
                <h2 className="text-lg font-extrabold text-[#1F2A20]">Notifications &amp; Alerts</h2>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'dailyBulletins',
                    title: 'Daily Morning Mandi Rates',
                    desc: 'Updated modal prices for your saved crops and district mandis.',
                  },
                  {
                    key: 'priceAlerts',
                    title: 'Price Surge / Drop Alerts',
                    desc: 'Highlights significant upward or downward price shifts.',
                  },
                  {
                    key: 'cropStageReminders',
                    title: 'Seasonal Crop Stage Reminders',
                    desc: 'Monthly sowing, irrigation, and harvest stage updates.',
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
                <h2 className="text-lg font-extrabold text-[#1F2A20]">Security &amp; Data</h2>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF9F3] border border-[#E0DDD0] space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">Account Status</span>
                  <span className="font-bold text-emerald-800">Active Session</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">Account ID</span>
                  <span className="font-mono text-xs text-[#1F2A20]">{user?._id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6C5D] font-semibold">Member Since</span>
                  <span className="font-semibold text-[#1F2A20]">{formatDate(user?.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportFarmSummary}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF9F3] border border-[#E0DDD0] text-xs sm:text-sm font-bold text-[#245A3A] cursor-pointer"
                >
                  📥 Export My Farm Summary
                </button>

                <button
                  type="button"
                  onClick={handleClearAppCache}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 cursor-pointer"
                >
                  🧹 Clear App Cache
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
