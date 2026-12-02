'use client';

import { useId } from 'react';
import { useTranslation, SUPPORTED_LANGUAGES } from '@/i18n/LanguageContext';

export default function LanguageSelector({
  variant = 'compact', // 'compact', 'expanded', 'pills', or 'cards'
  className = '',
  dark = false,
  glass = false,
  fullWidth = false,
}) {
  const { language, setLanguage } = useTranslation();
  const selectId = useId();

  if (variant === 'cards') {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 w-full ${className}`} role="radiogroup" aria-label="Select Interface Language">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isActive = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => setLanguage(lang.code)}
              className={`flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#245A3A]/10 border-[#245A3A] ring-2 ring-[#245A3A]/30 text-[#1F2A20] shadow-sm'
                  : 'bg-white border-[#E0DDD0] hover:border-[#245A3A]/60 text-[#39473A] hover:bg-[#FAF9F3]'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-black text-base leading-tight text-[#1F2A20]">
                  {lang.native}
                </span>
                <span className="text-xs text-[#5B6C5D] font-medium mt-0.5">
                  {lang.label}
                </span>
              </div>
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[#245A3A] text-white shadow-xs'
                    : 'border-2 border-stone-300 text-transparent'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="3" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'pills') {
    return (
      <div
        className={`inline-flex items-center p-1 rounded-xl gap-1 ${
          dark
            ? 'bg-emerald-950/40 border border-emerald-500/20'
            : 'bg-[#FAF9F3] border border-[#E0DDD0]'
        } ${className}`}
        role="group"
        aria-label="Language Selector"
      >
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isActive = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : dark
                  ? 'text-emerald-200 hover:bg-white/5 hover:text-white'
                  : 'text-[#39473A] hover:bg-black/5 hover:text-[#1F2A20]'
              }`}
              aria-pressed={isActive}
            >
              {lang.native}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`relative inline-flex items-center ${fullWidth ? 'w-full' : ''} ${className}`}>
      <label htmlFor={selectId} className="sr-only">
        Select Language (भाषा चुनें)
      </label>
      <div className={`relative flex items-center ${fullWidth ? 'w-full' : ''}`}>
        <span
          className={`absolute left-3 text-sm pointer-events-none ${
            glass ? 'text-white/90' : dark ? 'text-emerald-400' : 'text-[#5B6C5D]'
          }`}
          aria-hidden="true"
        >
          🌐
        </span>
        <select
          id={selectId}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={`appearance-none pl-8 pr-8 py-1.5 text-xs sm:text-sm font-semibold rounded-full focus:outline-none focus:ring-2 focus:ring-[#245A3A] cursor-pointer shadow-2xs transition-colors ${
            fullWidth ? 'w-full' : ''
          } ${
            glass
              ? 'bg-white/10 backdrop-blur-md border border-white/30 text-white hover:border-white/60 focus:ring-white/60'
              : dark
              ? 'bg-[#0E2016] border border-emerald-500/30 text-emerald-100 hover:border-emerald-400'
              : 'bg-white border border-[#E0DDD0] text-[#1F2A20] hover:border-[#245A3A]/50'
          }`}
          aria-label="Change language (English, Hindi, Punjabi)"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              className={
                dark
                  ? 'bg-[#0B1711] text-emerald-100 font-medium py-1'
                  : 'bg-white text-[#1F2A20] font-medium py-1'
              }
            >
              {lang.native} ({lang.label})
            </option>
          ))}
        </select>
        <div
          className={`absolute right-2.5 pointer-events-none ${
            glass ? 'text-white/85' : dark ? 'text-emerald-400' : 'text-[#5B6C5D]'
          }`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
      </div>
    </div>
  );
}

