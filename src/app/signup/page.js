'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lora } from 'next/font/google';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { syncFirebaseSession, getFirebaseAuthErrorMessage } from '@/lib/firebaseAuthHelpers';
import { useTranslation } from '@/i18n/LanguageContext';
import KrishiMitraLogo from '@/components/common/KrishiMitraLogo';

const lora = Lora({ subsets: ['latin'], weight: ['600', '700'] });

export default function SignupPage() {
  const router = useRouter();
  const { t, language, setLanguage } = useTranslation();

  const langOptions = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  ];

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    otp: '',
    agreeTerms: false,
  });

  const [otpSent, setOtpSent] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [otpSuccessNotice, setOtpSuccessNotice] = useState(null);

  const recaptchaRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!recaptchaRef.current) {
      recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // Ignore cleanup errors on unmount
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const cleanPhoneDigits = formData.phone.replace(/\D/g, '');
  const isPhoneValid = cleanPhoneDigits.length === 10;

  const validateField = (name, value) => {
    let error = '';

    if (name === 'fullName') {
      if (!value.trim()) {
        error = t('auth.validation.nameRequired');
      } else if (value.trim().length < 2) {
        error = t('auth.validation.nameMin');
      }
    }

    if (name === 'phone') {
      const cleanPhone = value.replace(/\D/g, '');
      if (!cleanPhone) {
        error = t('auth.validation.phoneRequired');
      } else if (cleanPhone.length !== 10) {
        error = t('auth.validation.phoneValid');
      }
    }

    if (name === 'otp') {
      const cleanOtp = String(value || '').replace(/\D/g, '');
      if (!cleanOtp || cleanOtp.length !== 6) {
        error = t('auth.otpRequired') || 'Please enter the 6-digit OTP.';
      }
    }

    if (name === 'agreeTerms') {
      if (!value) {
        error = t('auth.validation.termsRequired');
      }
    }

    return error;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let val = type === 'checkbox' ? checked : value;

    if (name === 'phone') {
      val = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'otp') {
      val = value.replace(/\D/g, '').slice(0, 6);
    }

    setFormData((prev) => ({ ...prev, [name]: val }));
    setServerError(null);
    setOtpSuccessNotice(null);

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, val),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, val),
    }));
  };

  const handleGoogleAuth = async () => {
    setServerError(null);
    setOtpSuccessNotice(null);
    setIsGoogleLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncFirebaseSession(result.user, {
        preferredLanguage: language,
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setServerError(getFirebaseAuthErrorMessage(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!isPhoneValid) {
      setTouched((prev) => ({ ...prev, phone: true }));
      setErrors((prev) => ({
        ...prev,
        phone: validateField('phone', formData.phone),
      }));
      return;
    }

    setServerError(null);
    setOtpSuccessNotice(null);
    setIsSendingOtp(true);

    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await signInWithPhoneNumber(
        auth,
        `+91${cleanPhoneDigits}`,
        recaptchaRef.current
      );
      setConfirmationResult(result);
      setOtpSent(true);
      setResendTimer(30);
    } catch (err) {
      setServerError(getFirebaseAuthErrorMessage(err));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const fieldsToValidate = ['fullName', 'phone', 'agreeTerms'];
    if (otpSent) fieldsToValidate.push('otp');

    const validationErrors = {};
    const newTouched = {};

    fieldsToValidate.forEach((field) => {
      newTouched[field] = true;
      const err = validateField(field, formData[field]);
      if (err) validationErrors[field] = err;
    });

    if (!otpSent && isPhoneValid) {
      validationErrors.phone = t('auth.otpSendFirst') || 'Please tap Send OTP to receive your 6-digit code.';
    }

    setTouched(newTouched);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      if (!confirmationResult) {
        setServerError(t('auth.otpSendFirst') || 'Please tap Send OTP to receive your 6-digit code.');
        return;
      }

      setIsLoading(true);
      setServerError(null);
      try {
        const userCredential = await confirmationResult.confirm(formData.otp);
        if (formData.fullName.trim()) {
          await updateProfile(userCredential.user, {
            displayName: formData.fullName.trim(),
          });
        }
        await syncFirebaseSession(userCredential.user, {
          fullName: formData.fullName.trim(),
          preferredLanguage: language,
        });
        router.push('/dashboard');
        router.refresh();
      } catch (err) {
        setServerError(getFirebaseAuthErrorMessage(err));
      } finally {
        setIsLoading(false);
      }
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

      {/* ================= RIGHT COLUMN: 44% WARM OFF-WHITE SIGNUP FORM ================= */}
      <div className="lg:w-[44%] lg:h-screen relative flex-1 flex flex-col justify-center bg-[#f9f9f6] text-[#1F2A20] px-6 sm:px-8 py-6 overflow-y-auto lg:overflow-hidden">
        {/* Desktop Top-Right Compact Language Toggle */}
        <div
          className="hidden lg:inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#E0DDD0] shadow-2xs absolute top-6 right-8 z-20"
          role="group"
          aria-label="Language Selector"
        >
          {langOptions.map((opt) => {
            const isActive = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245A3A] ${
                  isActive
                    ? 'bg-[#245A3A] text-white border border-[#245A3A] shadow-xs'
                    : 'border border-gray-200 bg-gray-50/70 text-[#39473A] hover:bg-[#14532d]/10 hover:border-[#245A3A]/40 hover:text-[#14532d]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Header with Compact Language Selector */}
        <div className="flex lg:hidden items-center justify-between pb-4 mb-4 border-b border-[#E0DDD0]">
          <Link href="/" className="flex items-center">
            <KrishiMitraLogo theme="light" size="sm" />
          </Link>

          <div
            className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#E0DDD0] shadow-2xs"
            role="group"
            aria-label="Language Selector"
          >
            {langOptions.map((opt) => {
              const isActive = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#245A3A] text-white shadow-xs'
                      : 'text-[#5B6C5D] hover:text-[#1F2A20]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-[460px] w-full mx-auto space-y-3.5">
          {/* Header */}
          <div className="text-center lg:text-left space-y-0.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#14532d]">
              {t('auth.hiFarmer') || 'Hi Farmer'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5B6C5D]">
              {t('auth.welcomeToKm') || 'Welcome to KrishiMitra'}
            </p>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <span>⚠️</span> {serverError}
              </div>
            </div>
          )}

          {/* Mock OTP Verified Notice */}
          {otpSuccessNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                <span>✓</span> {otpSuccessNotice}
              </div>
            </div>
          )}

          {/* Continue with Google */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isGoogleLoading || isLoading}
              className="w-full h-10 rounded-lg bg-white border border-gray-300 shadow-sm hover:shadow-md hover:border-gray-400 font-semibold text-sm text-gray-800 transition-all focus:outline-none focus:ring-2 focus:ring-[#245A3A] flex items-center justify-center gap-2.5 cursor-pointer group disabled:opacity-70 disabled:cursor-wait"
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
              <span className="group-hover:text-[#245A3A] transition-colors">
                {t('auth.continueWithGoogle') || 'Continue with Google'}
              </span>
            </button>

            {/* OR Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-gray-200 w-full" />
              <span className="bg-[#f9f9f6] px-3 text-xs font-bold text-[#5B6C5D] uppercase tracking-wider relative">
                {t('common.or') || 'or'}
              </span>
              <div className="border-t border-gray-200 w-full" />
            </div>
          </div>

          {/* Signup Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Field 1: Full Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="fullName"
                className="block text-sm font-semibold text-[#1F2A20]"
              >
                {t('auth.fullNameLabel')} <span className="text-red-700">*</span>
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={formData.fullName}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={t('auth.fullNamePlaceholder')}
                disabled={isLoading}
                className={`w-full h-10 px-3.5 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/60 focus:outline-none focus:ring-2 transition-all ${
                  errors.fullName
                    ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                    : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                }`}
                aria-invalid={errors.fullName ? 'true' : 'false'}
                aria-describedby={errors.fullName ? 'name-error' : undefined}
              />
              {errors.fullName && (
                <p id="name-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                  <span>⚠️</span> {errors.fullName}
                </p>
              )}
            </div>

            {/* Field 2: Mobile Phone Number with +91 & Send OTP */}
            <div className="space-y-1.5">
              <label
                htmlFor="phone"
                className="block text-sm font-semibold text-[#1F2A20]"
              >
                {t('auth.phoneLabel')} <span className="text-red-700">*</span>
              </label>
              <div
                className={`flex items-center w-full h-10 rounded-lg border bg-white transition-all focus-within:ring-2 ${
                  errors.phone
                    ? 'border-red-500 focus-within:ring-red-400 focus-within:border-red-500'
                    : 'border-gray-200 focus-within:ring-[#245A3A] focus-within:border-[#245A3A]'
                }`}
              >
                <span
                  className="inline-flex items-center px-3 h-full text-xs font-bold text-[#1F2A20] bg-gray-50 border-r border-gray-200 rounded-l-lg select-none shrink-0"
                  aria-hidden="true"
                >
                  +91
                </span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t('auth.phonePlaceholder')}
                  disabled={isLoading}
                  className="flex-1 min-w-0 h-full px-3 bg-transparent text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/60 focus:outline-none"
                  aria-invalid={errors.phone ? 'true' : 'false'}
                  aria-describedby={errors.phone ? 'phone-error' : undefined}
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={!isPhoneValid || isLoading || isSendingOtp || (otpSent && resendTimer > 0)}
                  className="mr-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-[#245A3A] text-white hover:bg-[#1a442b] disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245A3A]"
                >
                  {isSendingOtp ? 'Sending...' : t('auth.sendOtp') || 'Send OTP'}
                </button>
              </div>
              {errors.phone && (
                <p id="phone-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                  <span>⚠️</span> {errors.phone}
                </p>
              )}
            </div>

            {/* Smoothly Revealed 6-Digit OTP Box */}
            {(otpSent || confirmationResult) && (
              <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                <label
                  htmlFor="otp"
                  className="block text-sm font-semibold text-[#1F2A20]"
                >
                  {t('auth.otpSentLabel') || 'Enter 6-Digit OTP'} <span className="text-red-700">*</span>
                </label>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={formData.otp}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t('auth.otpPlaceholder') || 'Enter 6-digit OTP'}
                  disabled={isLoading}
                  className={`w-full h-10 px-3.5 rounded-lg border bg-white text-[#1F2A20] text-sm tracking-widest font-mono placeholder:tracking-normal placeholder:font-sans placeholder:text-[#5B6C5D]/60 focus:outline-none focus:ring-2 transition-all ${
                    errors.otp
                      ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                  }`}
                  aria-invalid={errors.otp ? 'true' : 'false'}
                  aria-describedby={errors.otp ? 'otp-error' : undefined}
                />
                <div className="flex items-center justify-between text-xs text-[#5B6C5D]">
                  {resendTimer > 0 ? (
                    <span>
                      {t('auth.resendOtpIn', { seconds: resendTimer }) ||
                        `Resend OTP in ${resendTimer}s`}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="font-semibold text-[#245A3A] hover:underline cursor-pointer"
                    >
                      {t('auth.resendOtp') || 'Resend OTP'}
                    </button>
                  )}
                </div>
                {errors.otp && (
                  <p id="otp-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                    <span>⚠️</span> {errors.otp}
                  </p>
                )}
              </div>
            )}

            {/* Agree Terms */}
            <div className="pt-1">
              <div className="flex items-start">
                <input
                  id="agreeTerms"
                  name="agreeTerms"
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={isLoading}
                  className="w-4 h-4 mt-1 rounded text-[#245A3A] border-gray-300 focus:ring-[#245A3A] cursor-pointer"
                  aria-invalid={errors.agreeTerms ? 'true' : 'false'}
                />
                <label
                  htmlFor="agreeTerms"
                  className="ml-2.5 block text-xs sm:text-sm text-[#39473A] leading-relaxed select-none cursor-pointer"
                >
                  {t('auth.agreePrefix') || 'I agree to the'}{' '}
                  <Link
                    href="/#faq"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#245A3A] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245A3A] rounded"
                  >
                    {t('auth.platformTermsLink') || 'platform terms'}
                  </Link>{' '}
                  {t('auth.agreeAnd') || 'and'}{' '}
                  <Link
                    href="/#faq"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#245A3A] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245A3A] rounded"
                  >
                    {t('auth.privacyPolicyLink') || 'farmer privacy policy'}
                  </Link>
                  .
                </label>
              </div>
              {errors.agreeTerms && (
                <p className="text-xs text-red-700 font-medium flex items-center gap-1 pt-1">
                  <span>⚠️</span> {errors.agreeTerms}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-lg bg-[#245A3A] hover:bg-[#1a442b] active:bg-[#153622] text-white font-semibold text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#245A3A] focus:ring-offset-2 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
              >
                {isLoading ? (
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
                    <span>{t('auth.signingUp')}</span>
                  </>
                ) : (
                  <span>{t('auth.signUpBtn')}</span>
                )}
              </button>
            </div>
          </form>

          {/* Footer Link to Login */}
          <div className="pt-4 border-t border-[#E0DDD0] text-center">
            <p className="text-sm text-[#39473A]">
              {t('auth.haveAccount')}{' '}
              <Link
                href="/login"
                className="font-semibold text-[#245A3A] hover:text-[#1a442b] underline decoration-[#D9A441] underline-offset-4 decoration-2"
              >
                {t('auth.loginLink')}
              </Link>
            </p>
          </div>
        </div>
      </div>
      <div id="recaptcha-container" />
    </div>
  );
}
