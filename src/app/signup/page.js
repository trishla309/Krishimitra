'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lora } from 'next/font/google';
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
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState(null);

  const validateField = (name, value, currentFormData = formData) => {
    let error = '';

    if (name === 'fullName') {
      if (!value.trim()) {
        error = t('auth.validation.nameRequired');
      } else if (value.trim().length < 2) {
        error = t('auth.validation.nameMin');
      }
    }

    if (name === 'email') {
      if (value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        error = t('auth.validation.emailValid');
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

    if (name === 'password') {
      if (!value) {
        error = t('auth.validation.passwordRequired');
      } else if (value.length < 8) {
        error = t('auth.validation.passwordMin');
      }
    }

    if (name === 'confirmPassword') {
      if (!value) {
        error = t('auth.validation.confirmRequired');
      } else if (value !== currentFormData.password) {
        error = t('auth.validation.passwordsMatch');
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
    const val = type === 'checkbox' ? checked : value;

    const updatedFormData = { ...formData, [name]: val };
    setFormData(updatedFormData);
    setServerError(null);

    if (name === 'preferredLanguage') {
      setLanguage(val);
    }

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, val, updatedFormData),
      }));

      if (name === 'password' && touched.confirmPassword) {
        setErrors((prev) => ({
          ...prev,
          confirmPassword: validateField(
            'confirmPassword',
            updatedFormData.confirmPassword,
            updatedFormData
          ),
        }));
      }
    }
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, val, formData),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const fieldsToValidate = [
      'fullName',
      'email',
      'phone',
      'password',
      'confirmPassword',
      'agreeTerms',
    ];

    const validationErrors = {};
    const newTouched = {};

    fieldsToValidate.forEach((field) => {
      newTouched[field] = true;
      const err = validateField(field, formData[field], formData);
      if (err) validationErrors[field] = err;
    });

    setTouched(newTouched);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      setIsLoading(true);
      setServerError(null);

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.email.trim() || undefined,
            phone: formData.phone,
            password: formData.password,
            preferredLanguage: language,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setServerError(data.error || t('auth.registrationFailed') || 'Registration failed. Please check your details.');
          setIsLoading(false);
          return;
        }

        router.push('/dashboard');
        router.refresh();
      } catch (err) {
        console.error('Signup error:', err);
        setServerError(t('auth.networkError') || 'Network error. Please try again.');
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
          className="hidden lg:inline-flex items-center p-0.5 rounded-full bg-white border border-[#E0DDD0] shadow-2xs absolute top-6 right-8 z-20"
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

        <div className="max-w-[460px] w-full mx-auto space-y-3">
          {/* Header */}
          <div className="text-center space-y-0.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#14532d]">
              {t('auth.hiFarmer') || 'Hi Farmer'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5B6C5D]">
              {t('auth.welcomeToKm') || 'Welcome to KrishiMitra'}
            </p>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <span>⚠️</span> {serverError}
              </div>
            </div>
          )}

          {/* Continue with Google */}
          <div className="space-y-3">
            <a
              href="/api/auth/google"
              className="w-full h-10 rounded-lg bg-white border border-gray-300 shadow-sm hover:shadow-md hover:border-gray-400 font-semibold text-sm text-gray-800 transition-all focus:outline-none focus:ring-2 focus:ring-[#245A3A] flex items-center justify-center gap-2.5 cursor-pointer group"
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
            </a>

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
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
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
                className={`w-full h-10 px-3.5 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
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

            {/* Row: Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Field 2: Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-[#1F2A20]"
                >
                  {t('auth.emailLabel')}{' '}
                  <span className="text-xs font-normal text-[#5B6C5D]">
                    ({t('common.optional') || 'Optional'})
                  </span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t('auth.emailPlaceholder')}
                  disabled={isLoading}
                  className={`w-full h-10 px-3.5 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                    errors.email
                      ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                  }`}
                  aria-invalid={errors.email ? 'true' : 'false'}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
                {errors.email && (
                  <p id="email-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                    <span>⚠️</span> {errors.email}
                  </p>
                )}
              </div>

              {/* Field 3: Phone */}
              <div className="space-y-1.5">
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-[#1F2A20]"
                >
                  {t('auth.phoneLabel')} <span className="text-red-700">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={t('auth.phonePlaceholder')}
                  disabled={isLoading}
                  className={`w-full h-10 px-3.5 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                    errors.phone
                      ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                  }`}
                  aria-invalid={errors.phone ? 'true' : 'false'}
                  aria-describedby={errors.phone ? 'phone-error' : undefined}
                />
                {errors.phone && (
                  <p id="phone-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                    <span>⚠️</span> {errors.phone}
                  </p>
                )}
              </div>
            </div>

            {/* Row: Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Field 5: Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-[#1F2A20]"
                >
                  {t('auth.passwordLabel')} <span className="text-red-700">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder={t('auth.passwordPlaceholder')}
                    disabled={isLoading}
                    className={`w-full h-10 pl-3.5 pr-10 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                      errors.password
                        ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                        : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                    }`}
                    aria-invalid={errors.password ? 'true' : 'false'}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#5B6C5D] hover:text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] cursor-pointer"
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                    <span>⚠️</span> {errors.password}
                  </p>
                )}
              </div>

              {/* Field 6: Confirm Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-semibold text-[#1F2A20]"
                >
                  {t('auth.confirmPasswordLabel')} <span className="text-red-700">*</span>
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder={t('auth.confirmPasswordPlaceholder')}
                    disabled={isLoading}
                    className={`w-full h-10 pl-3.5 pr-10 rounded-lg border bg-white text-[#1F2A20] text-sm placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                      errors.confirmPassword
                        ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                        : 'border-gray-200 focus:ring-[#245A3A] focus:border-[#245A3A]'
                    }`}
                    aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                    aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#5B6C5D] hover:text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] cursor-pointer"
                    aria-label={showConfirmPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  >
                    {showConfirmPassword ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="confirm-error" className="text-xs text-red-700 font-medium flex items-center gap-1 pt-0.5">
                    <span>⚠️</span> {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            {/* Field 7: Agree Terms */}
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
                  className="w-4 h-4 mt-1 rounded text-[#245A3A] border-[#E0DDD0] focus:ring-[#245A3A]"
                  aria-invalid={errors.agreeTerms ? 'true' : 'false'}
                />
                <label
                  htmlFor="agreeTerms"
                  className="ml-2.5 block text-xs sm:text-sm text-[#39473A] leading-relaxed select-none"
                >
                  {t('auth.agreeTermsLabel')}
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
    </div>
  );
}
