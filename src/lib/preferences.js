/**
 * Client-side user preferences for Display & Readability, Units, Voice, and Selling Defaults.
 * Persisted in localStorage (`km_prefs`) and applied globally to <html>.
 */

export const DEFAULT_PREFS = {
  voiceEnabled: true,
  voiceSpeed: 'normal', // 'slow' | 'normal'
  textSize: 'standard', // 'standard' | 'large'
  screenMode: 'daylight', // 'daylight' | 'high-contrast'
  weightUnit: 'quintal', // 'quintal' | 'kg' | 'mann'
  landUnit: 'acre', // 'acre' | 'hectare' | 'bigha'
  defaultTransportRate: 25, // ₹/km
};

export function getPreferences() {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = localStorage.getItem('km_prefs');
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(partial) {
  const current = getPreferences();
  const next = { ...current, ...partial };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('km_prefs', JSON.stringify(next));
      // Keep legacy voice key synced
      if (partial.voiceEnabled !== undefined) {
        localStorage.setItem('km_voice_enabled', String(partial.voiceEnabled));
      }
    } catch {}
    applyDisplayPreferences(next);
  }
  return next;
}

export function applyDisplayPreferences(prefs = null) {
  if (typeof document === 'undefined') return;
  const p = prefs || getPreferences();
  const html = document.documentElement;

  if (p.textSize === 'large') {
    html.classList.add('km-large-text');
  } else {
    html.classList.remove('km-large-text');
  }

  if (p.screenMode === 'high-contrast') {
    html.classList.add('km-high-contrast');
  } else {
    html.classList.remove('km-high-contrast');
  }
}

/**
 * Formats a ₹/Quintal modal price into the user's preferred primary weight unit.
 */
export function formatPriceInPreferredUnit(modalPricePerQuintal, weightUnit = 'quintal') {
  if (typeof modalPricePerQuintal !== 'number' || isNaN(modalPricePerQuintal)) {
    return { value: '—', unit: '' };
  }
  if (weightUnit === 'kg') {
    return {
      value: `₹${(modalPricePerQuintal / 100).toFixed(2)}`,
      unit: '/ kg',
    };
  }
  if (weightUnit === 'mann') {
    return {
      value: `₹${Math.round(modalPricePerQuintal * 0.4).toLocaleString('en-IN')}`,
      unit: '/ Mann (40 kg)',
    };
  }
  return {
    value: `₹${Math.round(modalPricePerQuintal).toLocaleString('en-IN')}`,
    unit: '/ Qtl',
  };
}
