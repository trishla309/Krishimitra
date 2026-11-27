'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/LanguageContext';
import LanguageSelector from '@/components/common/LanguageSelector';

export default function Navbar({ theme = 'dark' }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const isDark = theme === 'dark';

  useEffect(() => {
    // Check if user is currently authenticated
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-200 ${
        isDark
          ? 'bg-[#08130D]/90 backdrop-blur-xl border-b border-emerald-500/15'
          : 'bg-[#F4F3E8]/95 backdrop-blur-md border-b border-[#E0DDD0]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-lg p-1"
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-[#18442b] text-white flex items-center justify-center shadow-md shadow-emerald-950/50 group-hover:scale-105 transition-transform">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253"
                />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className={`text-xl sm:text-2xl font-black tracking-tight font-sans ${isDark ? 'text-white' : 'text-[#1F2A20]'}`}>
                Krishi<span className="text-emerald-400">Mitra</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-400/90 tracking-widest uppercase -mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Agmarknet • AgTech</span>
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main Navigation">
            <Link
              href="#features"
              className={`text-sm font-medium transition-colors py-1 ${
                isDark ? 'text-emerald-100/80 hover:text-emerald-300' : 'text-[#39473A] hover:text-[#245A3A]'
              }`}
            >
              {t('nav.mandiPrices') || 'Mandi Prices'}
            </Link>
            <Link
              href="/crop-doctor"
              className={`text-sm font-medium transition-colors py-1 ${
                isDark ? 'text-emerald-100/80 hover:text-emerald-300' : 'text-[#39473A] hover:text-[#245A3A]'
              }`}
            >
              {t('nav.doctor') || 'Crop Doctor'}
            </Link>
            <Link
              href="/crop-suggestions"
              className={`text-sm font-medium transition-colors py-1 ${
                isDark ? 'text-emerald-100/80 hover:text-emerald-300' : 'text-[#39473A] hover:text-[#245A3A]'
              }`}
            >
              {t('nav.cropSuggestions') || 'Crop Advisory'}
            </Link>
            <Link
              href="#how-it-works"
              className={`text-sm font-medium transition-colors py-1 ${
                isDark ? 'text-emerald-100/80 hover:text-emerald-300' : 'text-[#39473A] hover:text-[#245A3A]'
              }`}
            >
              {t('nav.howItWorks') || 'How It Works'}
            </Link>
          </nav>

          {/* Desktop Actions & Language Selector */}
          <div className="hidden md:flex items-center gap-3">
            <LanguageSelector dark={isDark} />

            {currentUser ? (
              <Link
                href="/dashboard"
                className="text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 px-4 sm:px-5 py-2.5 rounded-xl shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all flex items-center gap-2"
              >
                <span>{t('nav.dashboard') || 'Dashboard'}</span>
                <span className="text-xs bg-slate-900 text-emerald-300 px-1.5 py-0.5 rounded font-bold">
                  {currentUser.fullName?.split(' ')[0]}
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`text-sm font-medium px-4 py-2 rounded-xl border transition-all ${
                    isDark
                      ? 'text-emerald-200 hover:text-white border-emerald-500/30 hover:border-emerald-400 bg-white/5'
                      : 'text-[#245A3A] hover:text-[#1a442b] border-[#245A3A]/30 bg-white'
                  }`}
                >
                  {t('nav.login') || 'Sign In'}
                </Link>
                <Link
                  href="/signup"
                  className="text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 px-5 py-2 rounded-xl shadow-md shadow-emerald-500/25 transition-all"
                >
                  {t('nav.signup') || 'Get Started'}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Hamburger Button & Quick Lang */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageSelector dark={isDark} className="scale-90" />
            <button
              type="button"
              onClick={toggleMenu}
              className={`p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                isDark ? 'text-white hover:bg-white/10' : 'text-[#1F2A20] hover:bg-black/5'
              }`}
              aria-expanded={isOpen}
              aria-label={t('nav.toggleMenu')}
            >
              <svg
                className="w-7 h-7"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
                aria-hidden="true"
              >
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isOpen && (
        <div
          className={`md:hidden border-t px-4 pt-3 pb-6 space-y-4 shadow-2xl animate-in fade-in duration-150 ${
            isDark ? 'border-emerald-500/15 bg-[#0B1711] text-emerald-100' : 'border-[#E0DDD0] bg-[#FAF9F3] text-[#1F2A20]'
          }`}
        >
          <nav className="flex flex-col space-y-2" aria-label="Mobile Navigation">
            <Link
              href="#features"
              onClick={closeMenu}
              className={`px-3 py-3 rounded-xl text-base font-medium ${
                isDark ? 'hover:bg-white/5 text-emerald-100' : 'hover:bg-[#245A3A]/10 text-[#1F2A20]'
              }`}
            >
              {t('nav.mandiPrices') || 'Mandi Prices'}
            </Link>
            <Link
              href="/crop-doctor"
              onClick={closeMenu}
              className={`px-3 py-3 rounded-xl text-base font-medium ${
                isDark ? 'hover:bg-white/5 text-emerald-100' : 'hover:bg-[#245A3A]/10 text-[#1F2A20]'
              }`}
            >
              {t('nav.doctor') || 'AI Crop Doctor'}
            </Link>
            <Link
              href="/crop-suggestions"
              onClick={closeMenu}
              className={`px-3 py-3 rounded-xl text-base font-medium ${
                isDark ? 'hover:bg-white/5 text-emerald-100' : 'hover:bg-[#245A3A]/10 text-[#1F2A20]'
              }`}
            >
              {t('nav.cropSuggestions') || 'Crop Advisory'}
            </Link>
            <Link
              href="#how-it-works"
              onClick={closeMenu}
              className={`px-3 py-3 rounded-xl text-base font-medium ${
                isDark ? 'hover:bg-white/5 text-emerald-100' : 'hover:bg-[#245A3A]/10 text-[#1F2A20]'
              }`}
            >
              {t('nav.howItWorks') || 'How It Works'}
            </Link>
          </nav>

          <div className={`pt-3 border-t flex flex-col gap-2.5 ${isDark ? 'border-emerald-500/15' : 'border-[#E0DDD0]'}`}>
            {currentUser ? (
              <Link
                href="/dashboard"
                onClick={closeMenu}
                className="w-full text-center py-3 rounded-xl text-base font-bold text-slate-950 bg-emerald-400 active:bg-emerald-300 shadow-md flex items-center justify-center gap-2"
              >
                <span>{t('nav.goToDashboard') || 'Go to Dashboard'}</span>
                <span className="text-xs bg-slate-900 text-emerald-300 px-2 py-0.5 rounded font-bold">
                  {currentUser.fullName}
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className={`w-full text-center py-3 rounded-xl text-base font-semibold border ${
                    isDark
                      ? 'text-emerald-200 border-emerald-500/30 bg-white/5'
                      : 'text-[#245A3A] bg-white border-[#245A3A]/30'
                  }`}
                >
                  {t('nav.login') || 'Sign In'}
                </Link>
                <Link
                  href="/signup"
                  onClick={closeMenu}
                  className="w-full text-center py-3 rounded-xl text-base font-bold text-slate-950 bg-emerald-400 active:bg-emerald-300 shadow-md"
                >
                  {t('nav.signup') || 'Get Started Free'}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
