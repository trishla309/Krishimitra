'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import en from './locales/en.json';
import hi from './locales/hi.json';
import pa from './locales/pa.json';
import { applyDisplayPreferences } from '@/lib/preferences';

const dictionaries = { en, hi, pa };

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिंदी' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
];

const DEFAULT_LANGUAGE = 'en';

// React Context API: creates a global shared store for multilingual translations (en/hi/pa)
const LanguageContext = createContext({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: (key) => key,
  languages: SUPPORTED_LANGUAGES,
});

/**
 * Resolves a nested key (e.g. 'nav.mandiPrices') inside an object
 */
function resolveKey(obj, path) {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function LanguageProvider({ children, initialLocale = DEFAULT_LANGUAGE }) {
  const [language, setLanguageState] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('km_language');
        if (stored && ['en', 'hi', 'pa'].includes(stored)) {
          return stored;
        }
      } catch {}
    }
    return ['en', 'hi', 'pa'].includes(initialLocale) ? initialLocale : DEFAULT_LANGUAGE;
  });

  // On mount, apply saved language & display preferences
  useEffect(() => {
    applyDisplayPreferences();
    try {
      const match = document.cookie.match(/(?:^|; )km_locale=([^;]*)/);
      const cookieLang = match ? decodeURIComponent(match[1]) : null;
      const localLang = localStorage.getItem('km_language');

      const target = localLang || cookieLang;
      if (target && ['en', 'hi', 'pa'].includes(target) && target !== language) {
        setLanguageState(target);
      }
    } catch {}
  }, []);

  // useCallback memoizes setLanguage so child components don't re-render unnecessarily
  const setLanguage = useCallback((newLang) => {
    if (!['en', 'hi', 'pa'].includes(newLang)) return;

    // 1. Update React state immediately
    setLanguageState(newLang);

    // 2. Persist in localStorage (client-side) and cookie (read by RootLayout on server)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('km_language', newLang);
        // 3. Persist in cookie (1 year expiry)
        document.cookie = `km_locale=${newLang}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {}
    }

    // 4. If user is logged in, sync to server in background
    fetch('/api/user/language', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: newLang }),
    }).catch(() => {});
  }, []);

  /**
   * Safe translation helper with English fallback and parameter interpolation
   */
  const t = useCallback(
    (key, params = {}) => {
      if (!key) return '';

      // 1. Try current language
      const currentDict = dictionaries[language] || dictionaries[DEFAULT_LANGUAGE];
      let translation = resolveKey(currentDict, key);

      // 2. Fall back to English if missing or empty
      if (translation === undefined && language !== DEFAULT_LANGUAGE) {
        translation = resolveKey(dictionaries[DEFAULT_LANGUAGE], key);
      }

      // 3. If still missing, return parameter string if passed, or undefined so (t('key') || 'Fallback') works cleanly
      if (translation === undefined) {
        if (typeof params === 'string') return params;
        return undefined;
      }

      // 4. Interpolate parameters (e.g. {name})
      if (params && typeof params === 'object') {
        Object.keys(params).forEach((paramKey) => {
          translation = translation.replace(
            new RegExp(`\\{${paramKey}\\}`, 'g'),
            String(params[paramKey])
          );
        });
      }

      return translation;
    },
    [language]
  );

  const translateCropName = useCallback(
    (cropName) => {
      if (!cropName || typeof cropName !== 'string') return cropName || '';
      const raw = cropName.trim();
      const lower = raw.toLowerCase();
      const base = lower.replace(/\(.*?\)/g, '').trim();

      const direct = t(`farm.crops.${lower}`) || t(`farm.crops.${base}`);
      if (direct) return direct;

      const aliasMap = [
        ['paddy', 'paddy'],
        ['rice', 'paddy'],
        ['dhan', 'paddy'],
        ['wheat', 'wheat'],
        ['mustard', 'mustard'],
        ['rapeseed', 'mustard'],
        ['gram', 'gram'],
        ['chana', 'gram'],
        ['chickpea', 'gram'],
        ['potato', 'potato'],
        ['onion', 'onion'],
        ['tomato', 'tomato'],
        ['cotton', 'cotton'],
        ['maize', 'maize'],
        ['corn', 'maize'],
        ['soybean', 'soybean'],
        ['soyabean', 'soybean'],
        ['sugarcane', 'sugarcane'],
        ['groundnut', 'groundnut'],
        ['peanut', 'groundnut'],
        ['garlic', 'garlic'],
        ['chilli', 'chilli'],
        ['turmeric', 'turmeric'],
        ['moong', 'moong'],
        ['green gram', 'moong'],
        ['masoor', 'masoor'],
        ['lentil', 'masoor'],
        ['urad', 'urad'],
        ['black gram', 'urad'],
        ['arhar', 'arhar'],
        ['tur', 'arhar'],
        ['pigeon pea', 'arhar'],
        ['barley', 'barley'],
        ['bajra', 'bajra'],
        ['pearl millet', 'bajra'],
        ['jowar', 'jowar'],
        ['sorghum', 'jowar'],
        ['apple', 'apple'],
        ['banana', 'banana'],
        ['mango', 'mango'],
        ['cauliflower', 'cauliflower'],
        ['brinjal', 'brinjal'],
        ['okra', 'okra'],
        ['bhindi', 'okra'],
        ['pea', 'pea'],
      ];

      for (const [needle, key] of aliasMap) {
        if (lower.includes(needle)) {
          return t(`farm.crops.${key}`) || raw;
        }
      }
      return raw;
    },
    [t]
  );

  const translateStateName = useCallback(
    (stateName) => {
      if (!stateName || typeof stateName !== 'string') return stateName || '';
      const raw = stateName.trim();
      const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      return t(`geo.states.${key}`) || raw;
    },
    [t]
  );

  const translateUnit = useCallback(
    (unitName) => {
      if (!unitName || typeof unitName !== 'string') return unitName || '';
      const raw = unitName.trim();
      const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, '');
      return t(`units.${key}`) || raw;
    },
    [t]
  );

  const speechLang = language === 'pa' ? 'pa-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';

  const contextValue = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      translateCropName,
      translateStateName,
      translateUnit,
      speechLang,
      languages: SUPPORTED_LANGUAGES,
    }),
    [language, setLanguage, t, translateCropName, translateStateName, translateUnit, speechLang]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
}

export const useLanguage = useTranslation;

