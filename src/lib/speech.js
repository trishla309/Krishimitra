/**
 * Unified Web Speech API helper for KrishiMitra (English, Hindi, Punjabi)
 * Ensures genuine native voice selection (hi-IN, pa-IN -> hi-IN fallback, en-IN)
 * and clear speaking rate for numbers and mandi prices.
 */

const CROP_SPEECH_NAMES = {
  wheat: { en: 'Wheat', hi: 'गेहूं', pa: 'ਕਣਕ' },
  paddy: { en: 'Paddy', hi: 'धान', pa: 'ਝੋਨਾ' },
  rice: { en: 'Rice', hi: 'चावल', pa: 'ਚੌਲ' },
  mustard: { en: 'Mustard', hi: 'सरसों', pa: 'ਸਰ੍ਹੋਂ' },
  potato: { en: 'Potato', hi: 'आलू', pa: 'ਆਲੂ' },
  gram: { en: 'Gram', hi: 'चना', pa: 'ਛੋਲੇ' },
  cotton: { en: 'Cotton', hi: 'कपास', pa: 'ਕਪਾਹ' },
  maize: { en: 'Maize', hi: 'मक्का', pa: 'ਮੱਕੀ' },
  soybean: { en: 'Soybean', hi: 'सोयाबीन', pa: 'ਸੋਇਆਬੀਨ' },
  tomato: { en: 'Tomato', hi: 'टमाटर', pa: 'ਟਮਾਟਰ' },
  onion: { en: 'Onion', hi: 'प्याज', pa: 'ਪਿਆਜ਼' },
  sugarcane: { en: 'Sugarcane', hi: 'गन्ना', pa: 'ਗੰਨਾ' },
};

export function localizeCropForSpeech(cropName, language = 'en') {
  if (!cropName || typeof cropName !== 'string') return '';
  const key = cropName.trim().toLowerCase();
  const entry = CROP_SPEECH_NAMES[key];
  if (!entry) return cropName;
  return entry[language] || entry.en;
}

function getVoicesAsync() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      resolve(voices);
      return;
    }

    let resolved = false;
    const handleVoicesChanged = () => {
      if (resolved) return;
      resolved = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
      resolve(window.speechSynthesis.getVoices() || []);
    };

    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);

    // Timeout fallback if browser doesn't fire voiceschanged
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
        resolve(window.speechSynthesis.getVoices() || []);
      }
    }, 500);
  });
}

function selectVoiceForLanguage(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const lower = (v) => (v.lang || '').toLowerCase();

  if (language === 'pa') {
    return (
      voices.find((v) => lower(v) === 'pa-in') ||
      voices.find((v) => lower(v).startsWith('pa')) ||
      voices.find((v) => lower(v) === 'hi-in') ||
      voices.find((v) => lower(v).startsWith('hi')) ||
      null
    );
  }

  if (language === 'hi') {
    return (
      voices.find((v) => lower(v) === 'hi-in') ||
      voices.find((v) => lower(v).startsWith('hi')) ||
      null
    );
  }

  return (
    voices.find((v) => lower(v) === 'en-in') ||
    voices.find((v) => lower(v).startsWith('en-')) ||
    voices.find((v) => lower(v).startsWith('en')) ||
    null
  );
}

export function stopSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakInLanguage(text, language = 'en', { onStart, onEnd, onError } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    if (onError) onError();
    return false;
  }

  let speechRate = 0.92;
  try {
    const enabled = localStorage.getItem('km_voice_enabled');
    if (enabled === 'false') {
      if (onEnd) onEnd();
      return false;
    }
    const prefsRaw = localStorage.getItem('km_prefs');
    if (prefsRaw) {
      const prefs = JSON.parse(prefsRaw);
      if (prefs.voiceEnabled === false) {
        if (onEnd) onEnd();
        return false;
      }
      if (prefs.voiceSpeed === 'slow') speechRate = 0.78;
    }
  } catch {}

  window.speechSynthesis.cancel();

  const voices = await getVoicesAsync();
  const matchedVoice = selectVoiceForLanguage(voices, language);

  const utterance = new SpeechSynthesisUtterance(text);
  const targetLang = language === 'pa' ? 'pa-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.lang = matchedVoice?.lang || targetLang;
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }
  utterance.rate = speechRate;
  utterance.pitch = 1;

  utterance.onend = () => {
    if (onEnd) onEnd();
  };
  utterance.onerror = () => {
    if (onError) onError();
  };

  if (onStart) onStart();
  window.speechSynthesis.speak(utterance);
  return true;
}
