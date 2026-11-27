'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/LanguageContext';
import LanguageSelector from '@/components/common/LanguageSelector';

export default function SignupPage() {
  const router = useRouter();
  const { t, language, setLanguage } = useTranslation();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    preferredLanguage: language || 'hi',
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
      if (!value.trim()) {
        error = t('auth.validation.emailRequired');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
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
            email: formData.email,
            phone: formData.phone,
            password: formData.password,
            preferredLanguage: formData.preferredLanguage,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setServerError(data.error || 'Registration failed. Please check your details.');
          setIsLoading(false);
          return;
        }

        router.push('/dashboard');
        router.refresh();
      } catch (err) {
        console.error('Signup error:', err);
        setServerError('Network error. Please try again.');
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F3E8]">
      {/* ================= LEFT COLUMN: HERO / BRANDING ================= */}
      <div className="hidden lg:flex lg:w-5/12 bg-[#245A3A] text-white flex-col justify-between p-12 xl:p-16 relative overflow-hidden">
        {/* Subtle decorative overlays */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 15% 25%, #D9A441 0%, transparent 40%), radial-gradient(circle at 85% 85%, #4F7D45 0%, transparent 40%)`,
          }}
        />

        {/* Top Header Logo */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center text-[#D9A441] border border-white/20">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253"
                />
              </svg>
            </div>
            <div>
              <span className="text-2xl font-bold tracking-tight text-white">
                Krishi<span className="text-[#D9A441]">Mitra</span>
              </span>
              <p className="text-xs text-[#D9A441]/90 uppercase tracking-wider font-medium">
                {t('common.farmerPortal')}
              </p>
            </div>
          </Link>
        </div>

        {/* Center Value Proposition */}
        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-semibold tracking-wide text-[#D9A441] border border-white/10">
            🌱 {t('auth.signupTitle')}
          </div>

          <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-snug">
            {t('hero.titlePart1')} {t('hero.titleMandi')}
          </h2>

          <p className="text-sm xl:text-base text-[#E0DDD0]/90 leading-relaxed">
            {t('hero.subtitle')}
          </p>

          <div className="pt-2 space-y-3.5 text-sm text-[#E0DDD0]/90">
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#D9A441] text-[#1F2A20] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                1
              </span>
              <span>{t('features.f1Title')}</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#D9A441] text-[#1F2A20] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                2
              </span>
              <span>{t('features.f2Title')}</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#D9A441] text-[#1F2A20] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                3
              </span>
              <span>{t('features.f3Title')}</span>
            </div>
          </div>
        </div>

        {/* Footer Link */}
        <div className="relative z-10 text-xs text-[#E0DDD0]/70 flex items-center justify-between">
          <Link
            href="/"
            className="hover:text-white transition-colors flex items-center gap-1.5 font-medium"
          >
            <span>←</span> {t('common.returnHome')}
          </Link>
          <span>{t('footer.projectInfoTitle')}</span>
        </div>
      </div>

      {/* ================= RIGHT COLUMN: SIGNUP FORM ================= */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-8 md:px-12 lg:px-14 xl:px-20 py-8 sm:py-12">
        {/* Header with Language Selector */}
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-[#E0DDD0]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#245A3A] flex items-center justify-center text-[#D9A441]">
              🌾
            </div>
            <span className="text-xl font-bold tracking-tight text-[#1F2A20]">
              Krishi<span className="text-[#245A3A]">Mitra</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSelector />
            <Link
              href="/"
              className="text-xs font-semibold text-[#245A3A] hover:underline hidden sm:inline"
            >
              {t('common.returnHome')}
            </Link>
          </div>
        </div>

        <div className="max-w-xl w-full mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2A20]">
              {t('auth.signupTitle')}
            </h1>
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
          <div className="space-y-4">
            <a
              href="/api/auth/google"
              className="w-full min-h-[50px] sm:min-h-[52px] rounded-xl bg-white hover:bg-stone-50 active:bg-stone-100 border border-[#E0DDD0] hover:border-[#245A3A]/40 text-[#1F2A20] font-semibold text-sm sm:text-base shadow-xs focus:outline-none focus:ring-2 focus:ring-[#245A3A] transition-all flex items-center justify-center gap-3 cursor-pointer group"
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
              <div className="border-t border-[#E0DDD0] w-full" />
              <span className="bg-[#F4F3E8] px-3 text-xs font-bold text-[#5B6C5D] uppercase tracking-wider relative">
                {t('common.or') || 'or'}
              </span>
              <div className="border-t border-[#E0DDD0] w-full" />
            </div>
          </div>

          {/* Signup Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5" noValidate>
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
                className={`w-full min-h-[48px] sm:min-h-[50px] px-4 rounded-xl border bg-white text-[#1F2A20] text-base placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                  errors.fullName
                    ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                    : 'border-[#E0DDD0] focus:ring-[#245A3A] focus:border-[#245A3A]'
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
                  {t('auth.emailLabel')} <span className="text-red-700">*</span>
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
                  className={`w-full min-h-[48px] sm:min-h-[50px] px-4 rounded-xl border bg-white text-[#1F2A20] text-base placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                    errors.email
                      ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                      : 'border-[#E0DDD0] focus:ring-[#245A3A] focus:border-[#245A3A]'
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
                  className={`w-full min-h-[48px] sm:min-h-[50px] px-4 rounded-xl border bg-white text-[#1F2A20] text-base placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                    errors.phone
                      ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                      : 'border-[#E0DDD0] focus:ring-[#245A3A] focus:border-[#245A3A]'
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

            {/* Field 4: Preferred Language Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="preferredLanguage"
                className="block text-sm font-semibold text-[#1F2A20]"
              >
                {t('auth.preferredLanguageLabel')} <span className="text-red-700">*</span>
              </label>
              <div className="relative">
                <select
                  id="preferredLanguage"
                  name="preferredLanguage"
                  value={formData.preferredLanguage}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full min-h-[48px] sm:min-h-[50px] px-4 rounded-xl border border-[#E0DDD0] bg-white text-[#1F2A20] text-base focus:outline-none focus:ring-2 focus:ring-[#245A3A] appearance-none cursor-pointer"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
                </select>
                <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#5B6C5D]">
                  ▼
                </div>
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
                    className={`w-full min-h-[48px] sm:min-h-[50px] pl-4 pr-11 rounded-xl border bg-white text-[#1F2A20] text-base placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                      errors.password
                        ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                        : 'border-[#E0DDD0] focus:ring-[#245A3A] focus:border-[#245A3A]'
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
                    className={`w-full min-h-[48px] sm:min-h-[50px] pl-4 pr-11 rounded-xl border bg-white text-[#1F2A20] text-base placeholder:text-[#5B6C5D]/50 focus:outline-none focus:ring-2 transition-all ${
                      errors.confirmPassword
                        ? 'border-red-500 focus:ring-red-400 focus:border-red-500'
                        : 'border-[#E0DDD0] focus:ring-[#245A3A] focus:border-[#245A3A]'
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
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[50px] sm:min-h-[54px] rounded-xl bg-[#245A3A] hover:bg-[#1a442b] active:bg-[#153622] text-white font-semibold text-base shadow-xs focus:outline-none focus:ring-2 focus:ring-[#245A3A] focus:ring-offset-2 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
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
