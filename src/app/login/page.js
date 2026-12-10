// 'use client' marks this as a Client Component so it can use React hooks, Firebase popup, and browser events
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lora } from 'next/font/google';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { syncFirebaseSession, getFirebaseAuthErrorMessage } from '@/lib/firebaseAuthHelpers';
import { useTranslation } from '@/i18n/LanguageContext';
import KrishiMitraLogo from '@/components/common/KrishiMitraLogo';
import LanguageSelector from '@/components/common/LanguageSelector';

const lora = Lora({ subsets: ['latin'], weight: ['600', '700'] });

export default function LoginPage() {
  const router = useRouter();
  const { t, language } = useTranslation();

  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState(null);

  // Check for OAuth error parameter in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err) {
      if (err === 'google_auth_cancelled') {
        setServerError(t('auth.googleCancelled') || 'Google sign-in was canceled.');
      } else {
        setServerError(t('auth.googleFailed') || 'Google authentication could not be completed. Please try again.');
      }
    }
  }, [t]);

  const handleGoogleAuth = async () => {
    setServerError(null);
    setIsGoogleLoading(true);
    try {
      // signInWithPopup opens Google OAuth via Firebase Client SDK and returns a user credential
      const result = await signInWithPopup(auth, googleProvider);
      // Exchanges Firebase ID token for our backend HTTP-only JWT session cookie
      await syncFirebaseSession(result.user, {
        preferredLanguage: language,
      });
      router.push('/dashboard');
      router.refresh(); // Re-fetches Server Components so the new session cookie takes effect immediately
    } catch (err) {
      setServerError(getFirebaseAuthErrorMessage(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setServerError(null);
    setIsDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not enter Demo Portal. Please try again.');
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setServerError(err.message || 'Could not enter Demo Portal. Please try again.');
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-[#f9f9f6]">
      {/* ================= LEFT COLUMN: 56% UNIFIED SEAMLESS CANVAS ================= */}
      <div className="hidden lg:flex lg:w-[56%] lg:h-screen relative flex-col justify-end bg-[#ddd692] overflow-hidden">
        {/* Top-Left Logo + Eyebrow + Serif Headline directly over the sky */}
        <div className="absolute top-0 left-0 right-0 z-10 pt-9 px-12 space-y-2.5">
          <Link href="/" className="inline-flex items-center">
            <KrishiMitraLogo theme="light" size="md" />
          </Link>
          <p className="text-xs uppercase tracking-widest font-semibold text-[#14532d]/75 pt-2">
            {t('common.farmerPortal') || 'FARMER PORTAL'}
          </p>
          <h2 className={`${lora.className} text-3xl lg:text-4xl font-bold tracking-tight text-[#0f3d22] leading-snug`}>
            {t('auth.brandingTitle') || 'Sell Smarter. Farm Better.'}
          </h2>
        </div>

        {/* Flush Full-Width Uncropped Landscape Illustration */}
        <img
          src="/images/farmer-handshake.png?v=3"
          alt="Farmer and buyer handshake in agricultural field"
          className="w-full h-auto object-cover object-left block"
        />
      </div>

      {/* ================= RIGHT COLUMN: 44% HARMONIZED SAGE-CREAM LOGIN PANEL ================= */}
      <div className="lg:w-[44%] lg:h-screen relative flex-1 flex flex-col justify-center bg-[#f9f9f6] lg:bg-[#F2F4EA] text-[#1F2A20] px-6 sm:px-8 py-6 overflow-y-auto lg:overflow-hidden">
        {/* Desktop Top-Right Language Dropdown */}
        <div className="hidden lg:block absolute top-6 right-8 z-20">
          <LanguageSelector />
        </div>

        {/* Mobile Header / Brand & Language Dropdown */}
        <div className="flex lg:hidden items-center justify-between pb-4 mb-4 border-b border-[#E0DDD0]">
          <Link href="/" className="flex items-center">
            <KrishiMitraLogo theme="light" size="sm" />
          </Link>

          <LanguageSelector />
        </div>

        {/* Greeting Header Above Card */}
        <div className="max-w-[460px] w-full mx-auto mb-6 text-center lg:text-left">
          <h1 className={`${lora.className} text-3xl lg:text-4xl font-bold tracking-tight text-[#112D1C]`}>
            {t('auth.hiFarmer') || 'Hi Farmer'}
          </h1>
          <p className="mt-1.5 text-[15px] font-medium text-[#112D1C]/65 flex items-center justify-center lg:justify-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B8E93E] shrink-0" aria-hidden="true" />
            <span>{t('auth.welcomeToKm') || 'Welcome to KrishiMitra'}</span>
          </p>
        </div>

        <div className="max-w-[460px] w-full mx-auto space-y-5 lg:bg-white lg:rounded-2xl lg:p-8 lg:shadow-[0_10px_35px_rgba(17,45,28,0.06)] lg:border lg:border-[#112D1C]/[0.06]">
          {/* Server Error Alert */}
          {serverError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <span>⚠️</span> {serverError}
              </div>
            </div>
          )}

          {/* Continue with Google */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isGoogleLoading || isDemoLoading}
              className="w-full h-12 rounded-xl bg-white border border-gray-200 shadow-xs hover:shadow-md hover:border-gray-300 font-semibold text-sm text-[#112D1C] transition-all focus:outline-none focus:ring-2 focus:ring-[#1B5E3A] flex items-center justify-center gap-2.5 cursor-pointer group disabled:opacity-70 disabled:cursor-wait"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span className="group-hover:text-[#1B5E3A] transition-colors">
                {t('auth.continueWithGoogle') || 'Continue with Google'}
              </span>
            </button>

            {/* OR Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-gray-200 w-full" />
              <span className="bg-[#f9f9f6] lg:bg-white px-3 text-xs font-bold text-[#5B6C5D] uppercase tracking-wider relative">
                {t('common.or') || 'or'}
              </span>
              <div className="border-t border-gray-200 w-full" />
            </div>

            {/* Instant Demo Farmer Account Button */}
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isDemoLoading || isGoogleLoading}
              className="w-full h-12 rounded-xl bg-[#1B5E3A] hover:bg-[#14472C] active:bg-[#0D2315] text-white font-semibold text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1B5E3A] focus:ring-offset-2 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
            >
              {isDemoLoading ? (
                <>
                  <svg
                    className="animate-spin w-5 h-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    ></path>
                  </svg>
                  <span>Entering Demo Portal...</span>
                </>
              ) : (
                <span>Try Instant Demo Farmer Account →</span>
              )}
            </button>
          </div>

          {/* Footer Link to Sign Up */}
          <div className="pt-4 border-t border-[#E0DDD0] text-center">
            <p className="text-sm text-[#39473A]">
              {t('auth.noAccount')}{' '}
              <Link
                href="/signup"
                className="font-semibold text-[#1B5E3A] hover:text-[#14472C] underline decoration-[#D9A441] underline-offset-4 decoration-2"
              >
                {t('auth.signupLink')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
