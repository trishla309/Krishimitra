'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from '@/i18n/LanguageContext';

export default function DashboardSidebar({ user }) {
  const pathname = usePathname();
  const [optimisticPath, setOptimisticPath] = useState(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { t, language, setLanguage } = useTranslation();

  // Restore saved sidebar collapse preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem('km_sidebar_collapsed');
      if (saved === 'true') setIsCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('km_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Reset optimistic path once navigation completes and pathname updates
  useEffect(() => {
    setOptimisticPath(null);
  }, [pathname]);

  // Main User Navigation Links (Strictly Farmer Features - No Admin Items Mixed In)
  const navigationItems = [
    {
      name: t('nav.dashboard') || 'Dashboard',
      href: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
      isPrimary: true,
    },
    {
      name: t('nav.myFarm') || 'My Farm',
      href: '/my-farm',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
      isPrimary: true,
    },
    {
      name: t('nav.mandiPrices') || "Today's Rates",
      href: '/mandi-prices',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6H2.25m0 0H3m-1.5 0h.008v.008H1.5V6zm3 0h16.5m0 0h.75A.75.75 0 0122.5 6.75v.75m0-1.5H21m1.5 0h.008v.008H22.5V6zm-18 6h18m-18 6h18" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
      isPrimary: true,
    },
    {
      name: t('nav.priceTrends') || 'Past Price Graph',
      href: '/price-trends',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
    },
    {
      name: t('nav.priceForecast') || 'Sell or Store?',
      href: '/price-prediction',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
    },
    {
      name: t('nav.cropSuggestions') || 'What to Sow?',
      href: '/crop-suggestions',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
    },
    {
      name: t('nav.nearbyMandis') || 'Best Mandi Near Me',
      href: '/nearby-mandis',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
    },
    {
      name: t('nav.calendar') || 'Farming Calendar',
      href: '/calendar',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z" />
        </svg>
      ),
      badge: t('common.active') || 'Active',
    },
    {
      name: t('nav.doctor') || 'Crop Doctor',
      href: '/crop-doctor',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
        </svg>
      ),
      badge: 'AI Vision',
    },
    {
      name: t('nav.settings') || 'Settings',
      href: '/profile',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      badge: 'User Hub',
    },
  ];

  const effectivePath = optimisticPath || pathname;

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden bg-white border-b border-[#E0DDD0] p-4 flex items-center justify-between sticky top-0 z-40">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#245A3A] text-white flex items-center justify-center font-bold text-sm shadow-xs">
            KM
          </div>
          <span className="font-bold text-base text-[#1F2A20]">KrishiMitra</span>
        </Link>
        <div className="flex items-center gap-2">
          {/* Global Mobile Language Switcher */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF9F3] border border-[#E0DDD0]" role="group" aria-label="Language Switcher">
            {[
              { code: 'en', label: 'EN' },
              { code: 'hi', label: 'हिं' },
              { code: 'pa', label: 'ਪੰ' },
            ].map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  language === lang.code
                    ? 'bg-[#245A3A] text-white'
                    : 'text-[#39473A] hover:bg-black/5'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 rounded-lg text-[#1F2A20] hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
            aria-label={t('nav.toggleMenu') || 'Toggle Menu'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
              {isMobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex">
          <div className="w-72 bg-white h-full shadow-2xl flex flex-col justify-between p-5 animate-in slide-in-from-left duration-200">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#E0DDD0]">
                <Link href="/" className="flex items-center gap-2" onClick={() => setIsMobileOpen(false)}>
                  <div className="w-8 h-8 rounded-lg bg-[#245A3A] text-white flex items-center justify-center font-bold text-sm">
                    KM
                  </div>
                  <span className="font-bold text-base text-[#1F2A20]">KrishiMitra</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsMobileOpen(false)}
                  className="p-1 rounded-md text-[#5B6C5D] hover:text-[#1F2A20]"
                >
                  ✕
                </button>
              </div>

              <nav className="space-y-1 overflow-y-auto max-h-[55vh] pt-2" aria-label="Mobile Dashboard Navigation">
                {navigationItems.map((item) => {
                  const isActive = effectivePath === item.href;
                  const isPending = optimisticPath === item.href && pathname !== item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={true}
                      onClick={() => {
                        setOptimisticPath(item.href);
                        setIsMobileOpen(false);
                      }}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-[#245A3A] text-white shadow-xs'
                          : 'text-[#39473A] hover:bg-[#FAF9F3] hover:text-[#245A3A]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-[#D9A441]' : 'text-[#5B6C5D]'}>{item.icon}</span>
                        <span>{item.name}</span>
                      </div>
                      {isPending ? (
                        <span className="w-2 h-2 rounded-full bg-[#D9A441] animate-ping"></span>
                      ) : (
                        !item.isPrimary && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                              isActive ? 'bg-white/20 text-white' : 'bg-[#E0DDD0]/60 text-[#5B6C5D]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Mobile Footer */}
            <div className="pt-4 border-t border-[#E0DDD0] space-y-3">
              <Link
                href="/"
                className="block text-center text-xs font-medium text-[#5B6C5D] hover:text-[#245A3A] hover:underline"
              >
                {t('common.returnHome') || 'Return Home'}
              </Link>
            </div>
          </div>

          <div className="flex-1" onClick={() => setIsMobileOpen(false)}></div>
        </div>
      )}

      {/* Desktop Persistent Sidebar (Collapsible Mini-Rail) */}
      <aside
        className={`hidden lg:flex bg-white border-r border-[#E0DDD0] flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto transition-all duration-200 ${
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64 xl:w-72'
        }`}
      >
        <div className={isCollapsed ? 'p-3 space-y-5' : 'p-6 space-y-5'}>
          {/* Logo / Brand Header + Collapse Toggle */}
          <div className={`flex items-center ${isCollapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
            <Link href="/" className="flex items-center gap-3 group" title="KrishiMitra">
              <div className="w-10 h-10 rounded-xl bg-[#245A3A] text-white flex items-center justify-center shadow-sm group-hover:bg-[#1a442b] transition-colors shrink-0">
                <svg className="w-5 h-5 text-[#D9A441]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
                </svg>
              </div>
              {!isCollapsed && (
                <div>
                  <span className="text-xl font-bold tracking-tight text-[#1F2A20]">
                    Krishi<span className="text-[#245A3A]">Mitra</span>
                  </span>
                  <p className="text-[10px] text-[#4F7D45] uppercase tracking-wider font-semibold">
                    {t('common.farmerPortal') || 'Farmer Portal'}
                  </p>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg border border-[#E0DDD0] bg-[#FAF9F3] hover:bg-[#F4F3E8] text-[#39473A] hover:text-[#245A3A] transition-colors cursor-pointer shrink-0 text-xs font-bold"
            >
              {isCollapsed ? '▶' : '◀'}
            </button>
          </div>

          {/* Navigation Links with Optimistic Active Switching */}
          <nav className="space-y-1.5 pt-2" aria-label="Sidebar Navigation">
            {navigationItems.map((item) => {
              const isActive = effectivePath === item.href;
              const isPending = optimisticPath === item.href && pathname !== item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  title={isCollapsed ? item.name : undefined}
                  onClick={() => setOptimisticPath(item.href)}
                  className={`flex items-center ${isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3.5 py-2.5'} rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#245A3A] text-white shadow-xs'
                      : 'text-[#39473A] hover:bg-[#FAF9F3] hover:text-[#245A3A]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-[#D9A441]' : 'text-[#5B6C5D]'}>{item.icon}</span>
                    {!isCollapsed && <span>{item.name}</span>}
                  </div>

                  {!isCollapsed && (
                    isPending ? (
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D9A441] animate-ping"></span>
                      </span>
                    ) : (
                      !item.isPrimary && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            isActive ? 'bg-white/20 text-white' : 'bg-[#E0DDD0]/60 text-[#5B6C5D]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )
                    )
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Global Language Switcher & Return Home */}
        <div className={`border-t border-[#E0DDD0] bg-[#FAF9F3]/50 space-y-3 ${isCollapsed ? 'p-2.5' : 'p-4'}`}>
          {!isCollapsed ? (
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white border border-[#E0DDD0]"
              role="group"
              aria-label="Global Language Switcher"
            >
              {[
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिन्दी' },
                { code: 'pa', label: 'ਪੰਜਾਬੀ' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    language === lang.code
                      ? 'bg-[#245A3A] text-white shadow-xs'
                      : 'text-[#39473A] hover:bg-[#FAF9F3]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                const order = ['en', 'hi', 'pa'];
                setLanguage(order[(order.indexOf(language) + 1) % order.length]);
              }}
              title="Switch Language (English / हिन्दी / ਪੰਜਾਬੀ)"
              className="w-full py-1.5 rounded-lg bg-white border border-[#E0DDD0] text-[11px] font-extrabold text-[#245A3A] hover:bg-[#F4F3E8] cursor-pointer"
            >
              {language === 'pa' ? 'ਪੰ' : language === 'hi' ? 'हिं' : 'EN'}
            </button>
          )}

          <Link
            href="/"
            title={isCollapsed ? t('common.returnHome') || 'Return Home' : undefined}
            className="block text-center text-xs font-medium text-[#5B6C5D] hover:text-[#245A3A] hover:underline"
          >
            {isCollapsed ? '🏠' : t('common.returnHome') || 'Return Home'}
          </Link>
        </div>
      </aside>
    </>
  );
}
