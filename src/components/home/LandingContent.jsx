'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useTransform,
  useSpring,
} from 'framer-motion';
import { useTranslation } from '@/i18n/LanguageContext';
import KrishiMitraLogo from '@/components/common/KrishiMitraLogo';
import LanguageSelector from '@/components/common/LanguageSelector';
import SmoothScrollProvider from '@/components/home/SmoothScrollProvider';
import AnimatedCounter from '@/components/home/AnimatedCounter';
import MagneticButton from '@/components/home/MagneticButton';
import SpotlightCard from '@/components/home/SpotlightCard';
import ScrollScrubbedText from '@/components/home/ScrollScrubbedText';
import StickyFeatureShowcase from '@/components/home/StickyFeatureShowcase';

const heroContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const bentoContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const bentoCardVariants = {
  hidden: { opacity: 0, y: 90, rotate: -4, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 90, damping: 14 },
  },
};

const MARQUEE_RATES = [
  { crop: 'WHEAT (KHANNA)', price: '₹2,385/QTL', trend: '▲' },
  { crop: 'PADDY (LUDHIANA)', price: '₹2,320/QTL', trend: '▲' },
  { crop: 'MUSTARD (BATHINDA)', price: '₹5,650/QTL', trend: '▲' },
  { crop: 'COTTON (FAZILKA)', price: '₹7,120/QTL', trend: '▲' },
  { crop: 'POTATO (AGRA)', price: '₹1,420/QTL', trend: '▲' },
];

const CAPABILITY_ITEMS = [
  'GEMINI AI LEAF DOCTOR',
  'PAU LUDHIANA ADVISORY',
  '500+ APMC MANDIS',
  'REAL-TIME SPREAD COMPARISON',
  'MULTILINGUAL SUPPORT',
];

const benefitsContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const benefitItemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function LandingContent({ featuredMandi = null }) {
  const { t, translateCropName, translateStateName } = useTranslation();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeFeatureIndex, setActiveFeatureIndex] = useState(null);
  const highlightTimerRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    const handleScroll = () => {
      if (window.scrollY < 300) {
        setOpenFaq((prev) => (prev !== null ? null : prev));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavFeatureClick = (index) => {
    setActiveFeatureIndex(index);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setActiveFeatureIndex(null);
    }, 2400);
    const el = document.getElementById('innovative-features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const heroRef = useRef(null);
  const bannerRef = useRef(null);
  const achievementsRef = useRef(null);
  const benefitsRef = useRef(null);

  // useScroll tracks page scroll progress (0 to 1); useSpring smooths it for the top progress bar
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  // useTransform maps hero scroll progress to GPU-composited parallax (y) and camera zoom (scale)
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgY = useTransform(heroScroll, [0, 1], [0, 80]);
  const heroImgScale = useTransform(heroScroll, [0, 1], [1, 1.12]);
  const heroForegroundY = useTransform(heroScroll, [0, 1], [0, -60]);

  const { scrollYProgress: bannerScroll } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end start'],
  });
  const bannerImgY = useTransform(bannerScroll, [0, 1], ['-12%', '12%']);
  const bannerScale = useTransform(bannerScroll, [0, 0.55], [0.88, 1]);
  const bannerRadius = useTransform(bannerScroll, [0, 0.55], [36, 20]);

  const { scrollYProgress: achievementsScroll } = useScroll({
    target: achievementsRef,
    offset: ['start end', 'end start'],
  });
  const achievementsWatermarkX = useTransform(achievementsScroll, [0, 1], ['15%', '-25%']);

  const { scrollYProgress: benefitsScroll } = useScroll({
    target: benefitsRef,
    offset: ['start end', 'end start'],
  });
  const benefitsWatermarkX = useTransform(benefitsScroll, [0, 1], ['15%', '-25%']);

  const mandiCard = featuredMandi || {
    market: 'Khanna APMC',
    state: 'Punjab',
    commodity: 'Wheat',
    variety: 'PBW-826',
    modalPrice: 2480,
    priceChange: null,
  };

  const faqs = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        {/* Fixed 3px Top Scroll Progress Indicator */}
        <motion.div
          style={{ scaleX: progressScaleX }}
          className="fixed top-0 left-0 right-0 h-[3px] bg-[#B8E93E] origin-left z-50 pointer-events-none"
          aria-hidden="true"
        />
        <main className="w-full m-0 p-0 overflow-x-clip">
          {/* ============================================================== */}
          {/* 1. HERO SECTION: FULL-BLEED 100svh AGRICULTURAL LANDSCAPE BG    */}
          {/* ============================================================== */}
          <section
            ref={heroRef}
            className="relative w-full min-h-[100svh] flex flex-col justify-between overflow-hidden text-white bg-[#04140A] isolate"
          >
            {/* Full-bleed background layer (contained inside isolated stacking context) */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
              <motion.div
                style={{ y: heroImgY, scale: heroImgScale }}
                className="absolute inset-0 will-change-transform"
              >
                <Image
                  src="/images/hero-farm-landscape.jpg"
                  alt="Agricultural crop landscape at sunrise"
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="100vw"
                />
              </motion.div>
              {/* Sophisticated dark forest-green overlay & gradient:
              - Darker on the left for crisp text legibility
              - Lighter towards the right to keep the golden sunrise crop landscape visible
              - Subtle vignettes for navbar and section transition */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#04140A]/95 via-[#071D0F]/75 to-[#071D0F]/25"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-[#04140A]/60"
                aria-hidden="true"
              />
            </div>

            {/* Inner Content Wrapper */}
            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-12 sm:pb-16 flex-1 flex flex-col justify-between">
              {/* Embedded Top Navbar (Translucent over the background) */}
              <header className="flex items-center justify-between pb-6 sm:pb-8 relative z-20">
                {/* Logo */}
                <Link href="/" className="flex items-center">
                  <KrishiMitraLogo theme="dark" size="md" />
                </Link>

                {/* Grouped Frosted Glass Nav Pill */}
                <nav
                  className="hidden lg:flex items-center gap-6 xl:gap-7 bg-white/10 backdrop-blur-md border border-white/15 rounded-full px-5 py-2 text-sm font-medium text-white/90 shadow-sm"
                  aria-label="Hero Navigation"
                >
                  <button
                    type="button"
                    onClick={() => handleNavFeatureClick(0)}
                    className="hover:text-[#B8E93E] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t('nav.mandiPrices') || "Today's Rates"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavFeatureClick(1)}
                    className="hover:text-[#B8E93E] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t('nav.doctor') || 'Crop Doctor'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavFeatureClick(2)}
                    className="hover:text-[#B8E93E] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t('nav.cropSuggestions') || 'What to Sow?'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavFeatureClick(3)}
                    className="hover:text-[#B8E93E] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t('nav.nearbyMandis') || 'Best Mandi Near Me'}
                  </button>
                </nav>

                {/* Language Dropdown + Log In & Sign Up Buttons */}
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <LanguageSelector glass />

                  <Link
                    href="/login"
                    className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-white/40 hover:border-white bg-white/5 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm backdrop-blur-sm transition-all whitespace-nowrap"
                  >
                    {t('nav.login') || 'Log In'}
                  </Link>
                  <Link
                    href="/signup"
                    className="px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-bold text-xs sm:text-sm transition-all shadow-md hover:shadow-lg whitespace-nowrap"
                  >
                    {t('nav.signup') || 'Sign Up'}
                  </Link>
                </div>
              </header>

              {/* Hero Content Body: Left-aligned over the gradient */}
              <motion.div
                style={{ y: heroForegroundY }}
                className="w-full my-auto py-8 sm:py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8 will-change-transform"
              >
                <motion.div
                  variants={heroContainerVariants}
                  initial="hidden"
                  animate="visible"
                  className="max-w-2xl space-y-5 sm:space-y-6 text-left"
                >
                  {/* Eyebrow */}
                  <motion.div
                    variants={heroItemVariants}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#C4F246] font-bold text-xs tracking-wider uppercase shadow-xs"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C4F246] animate-pulse" />
                    {t('landing.heroBadge') || 'LIVE MANDI RATES & FARMING GUIDE'}
                  </motion.div>

                  {/* Main Tagline (Split-Text Line Reveal) */}
                  <h1 className="text-4xl sm:text-6xl xl:text-7xl font-black text-white tracking-tight leading-[1.08] drop-shadow-md">
                    <span className="block overflow-hidden">
                      <motion.span
                        className="block"
                        initial={{ y: '100%' }}
                        animate={{ y: '0%' }}
                        transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {t('landing.heroTitleLine1') || 'Know Your Market.'}
                      </motion.span>
                    </span>
                    <span className="block overflow-hidden">
                      <motion.span
                        className="block text-[#C4F246]"
                        initial={{ y: '100%' }}
                        animate={{ y: '0%' }}
                        transition={{ duration: 0.8, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {t('landing.heroTitleLine2') || 'Grow Smarter.'}
                      </motion.span>
                    </span>
                  </h1>

                  {/* Supporting Text */}
                  <motion.p
                    variants={heroItemVariants}
                    className="text-base sm:text-lg lg:text-xl text-white/90 max-w-xl leading-relaxed font-normal drop-shadow-sm"
                  >
                    {t('landing.heroSubtitle') ||
                      'Mandi prices, crop recommendations and market insights — everything you need to make more informed farming decisions.'}
                  </motion.p>

                  {/* Primary CTA */}
                  <motion.div
                    variants={heroItemVariants}
                    className="pt-2 sm:pt-4 flex flex-wrap items-center gap-4"
                  >
                    <MagneticButton>
                      <Link
                        href="/todays-rates"
                        className="px-8 py-3.5 sm:py-4 rounded-full bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-black text-sm sm:text-base inline-flex items-center gap-2.5 shadow-lg shadow-[#C4F246]/25 hover:shadow-[#C4F246]/40 transition-all cursor-pointer"
                      >
                        <span>{t('landing.heroCta') || 'Get Started'}</span>
                        <span className="text-lg leading-none transition-transform duration-200 group-hover:translate-x-[5px]">
                          →
                        </span>
                      </Link>
                    </MagneticButton>
                  </motion.div>
                </motion.div>

                {/* Subtle Floating Product Insight (Live MongoDB data) on the right */}
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
                  className="hidden lg:flex flex-col items-end gap-3 pb-2"
                >
                  <Link
                    href="/mandi-prices"
                    className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 text-white shadow-2xl hover:bg-black/55 hover:border-[#B8E93E]/60 transition-colors"
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-[#C4F246] animate-ping" />
                    <div className="text-xs">
                      <div className="font-semibold text-white/95">
                        {mandiCard.market} • {translateStateName(mandiCard.state)}
                      </div>
                      <div className="text-white/75 mt-0.5">
                        {translateCropName(mandiCard.commodity)}
                        {mandiCard.variety ? ` (${mandiCard.variety})` : ''}{' '}
                        {t('landing.modalLabel') || 'Modal'}:{' '}
                        <span className="font-bold text-[#C4F246]">
                          ₹{Number(mandiCard.modalPrice).toLocaleString('en-IN')}
                          {t('landing.perQtl') || '/Qtl'}
                        </span>{' '}
                        {typeof mandiCard.priceChange === 'number' && mandiCard.priceChange !== 0 ? (
                          <span
                            className={`font-bold ${mandiCard.priceChange > 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                          >
                            {mandiCard.priceChange > 0
                              ? `▲ +₹${mandiCard.priceChange}`
                              : `▼ -₹${Math.abs(mandiCard.priceChange)}`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>{t('landing.liveLabel') || 'Live'}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* DUAL OPPOSING LIVE MANDI & CAPABILITY MARQUEE BAND             */}
          {/* ============================================================== */}
          <div className="w-full bg-[#112D1C] border-y border-[#B8E93E]/25 overflow-hidden select-none">
            {/* Top Row: Scrolls Left */}
            <div className="py-2.5 border-b border-white/10 group overflow-hidden">
              <div className="flex w-max animate-[marquee_28s_linear_infinite] group-hover:[animation-play-state:paused]">
                {[...MARQUEE_RATES, ...MARQUEE_RATES].map((item, i) => (
                  <div
                    key={`rate-${item.crop}-${i}`}
                    className="inline-flex items-center gap-2.5 px-6 text-xs sm:text-sm font-bold text-white/95 whitespace-nowrap border-r border-white/10"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#B8E93E]" />
                    <span className="text-[#B8E93E]">{item.crop}</span>
                    <span className="font-mono text-white">{item.price}</span>
                    <span className="text-[#B8E93E]">{item.trend}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Row: Scrolls Right */}
            <div className="py-2 bg-[#0b1f13] group overflow-hidden">
              <div className="flex w-max animate-[marquee-reverse_32s_linear_infinite] group-hover:[animation-play-state:paused]">
                {[...CAPABILITY_ITEMS, ...CAPABILITY_ITEMS, ...CAPABILITY_ITEMS, ...CAPABILITY_ITEMS].map((cap, i) => (
                  <div
                    key={`cap-${i}`}
                    className="inline-flex items-center gap-4 px-5 text-[11px] sm:text-xs font-extrabold tracking-widest uppercase text-white/75 whitespace-nowrap"
                  >
                    <span>{cap}</span>
                    <span className="text-[#B8E93E]">•</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* SUBSEQUENT SECTIONS (ACHIEVEMENTS, FEATURES, FAQ, FOOTER)      */}
          {/* ============================================================== */}
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-16 sm:space-y-24">

            {/* ============================================================== */}
            {/* 2. ACHIEVEMENTS / NUMBERS SECTION: CRISP WHITE (IMAGE 3)       */}
            {/* ============================================================== */}
            <section
              ref={achievementsRef}
              className="relative overflow-hidden bg-white rounded-3xl p-6 sm:p-12 shadow-xs border border-stone-100 space-y-10 sm:space-y-12"
            >
              <motion.div
                style={{ x: achievementsWatermarkX }}
                className="pointer-events-none select-none absolute -top-2 left-0 whitespace-nowrap font-black text-6xl sm:text-8xl tracking-tighter text-[#112D1C] opacity-[0.06] will-change-transform"
                aria-hidden="true"
              >
                KRISHIMITRA • LIVE MANDI • AI CROP DOCTOR • KRISHIMITRA • LIVE MANDI
              </motion.div>
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
                    {t('landing.achievementsBadge')}
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight leading-tight">
                    {t('landing.achievementsTitle')}
                  </h2>
                </div>
                <ScrollScrubbedText
                  text={t('landing.achievementsDesc')}
                  className="lg:col-span-5 text-sm sm:text-base font-semibold text-[#112D1C] leading-relaxed pt-2"
                />
              </div>

              {/* 4 Stat Columns */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 pt-4 border-t border-stone-100">
                <div className="space-y-1.5">
                  <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">
                    <AnimatedCounter target={500} suffix="+" />
                  </div>
                  <p className="text-xs text-[#5B6C5D] leading-snug">{t('landing.stat1Desc')}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">
                    <AnimatedCounter target={20} suffix="+" />
                  </div>
                  <p className="text-xs text-[#5B6C5D] leading-snug">{t('landing.stat2Desc')}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">
                    <AnimatedCounter target={94} suffix="%" />
                  </div>
                  <p className="text-xs text-[#5B6C5D] leading-snug">{t('landing.stat3Desc')}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">
                    <AnimatedCounter value={t('landing.stat4Value') || '100%'} />
                  </div>
                  <p className="text-xs text-[#5B6C5D] leading-snug">{t('landing.stat4Desc')}</p>
                </div>
              </div>
            </section>

            {/* ============================================================== */}
            {/* 3. INNOVATIVE FEATURES: COMPACT 4-CARD SCROLLYTELLING SHOWCASE */}
            {/* ============================================================== */}
            <section className="space-y-8 sm:space-y-10" id="innovative-features">
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
                  {t('landing.featuresBadge')}
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
                  {t('landing.featuresTitle')}
                </h2>
              </div>

              <StickyFeatureShowcase
                activeIndex={activeFeatureIndex}
                features={[
                  {
                    step: '01',
                    title: "Today's Rates",
                    description:
                      'Live APMC wholesale modal, minimum, and maximum rates updated every morning.',
                    href: '/todays-rates',
                    image: '/images/tractor-mandi.jpg',
                    alt: 'Agricultural tractor harvesting golden wheat fields',
                    badge: 'Khanna • ₹2,385/Qtl',
                  },
                  {
                    step: '02',
                    title: 'Crop Doctor',
                    description:
                      'Snap a leaf photo to detect crop diseases and get verified PAU Ludhiana remedies.',
                    href: '/ai-crop-doctor',
                    image: '/images/crop-diagnosis.jpg',
                    alt: 'Crop leaf disease scanner and diagnosis AI',
                    badge: '94% AI Accuracy',
                  },
                  {
                    step: '03',
                    title: 'What to Sow?',
                    description:
                      "Data-backed seasonal crop recommendations tailored to your district's soil and climate.",
                    href: '/what-to-sow',
                    image: '/images/smart-irrigation.jpg',
                    alt: 'Smart agricultural field irrigation and soil advisory',
                    badge: 'Soil & Climate',
                  },
                  {
                    step: '04',
                    title: 'Best Mandi Near Me',
                    description:
                      'Compare net returns across neighboring mandis after transport costs to avoid distress selling.',
                    href: '/best-mandi',
                    image: '/images/hero-farm-landscape.jpg',
                    alt: 'Nearby agricultural markets and mandi route comparison',
                    badge: 'Max Net Return',
                  },
                ]}
              />
            </section>

            {/* ============================================================== */}
            {/* 4. SPLIT SHOWCASE CARDS: OVERLAY PHOTO & STAT CARD (IMAGE 4)   */}
            {/* ============================================================== */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left Column: Image with Floating White Card Inside */}
              <motion.div
                initial={{ opacity: 0, y: 90, rotate: -4, scale: 0.92 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ type: 'spring', stiffness: 90, damping: 14 }}
                whileHover={{ y: -12, scale: 1.02 }}
                className="lg:col-span-6 rounded-[2rem] overflow-hidden relative min-h-[420px] border border-transparent hover:border-[#B8E93E] shadow-lg hover:shadow-[0_18px_40px_rgba(184,233,62,0.18)] transition-all group"
              >
                <Image
                  src="/images/smart-irrigation.jpg"
                  alt="Drone field monitoring for precision farming"
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  sizes="(max-width: 768px) 100vw, 600px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                {/* Floating White Card Inside Bottom of Image */}
                <div className="absolute bottom-5 left-5 right-5 bg-white p-5 sm:p-6 rounded-2xl shadow-xl space-y-3">
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#EAF9BE] text-[#416209] font-bold text-[10px] uppercase">
                    {t('landing.fieldDiagnostics')}
                  </span>
                  <p className="text-xs sm:text-sm text-[#112417] font-medium leading-relaxed">
                    {t('landing.fieldDiagnosticsDesc')}
                  </p>
                  <div>
                    <MagneticButton>
                      <Link
                        href="/ai-crop-doctor"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-bold text-xs transition-colors shadow-xs"
                      >
                        <span>{t('landing.scanPlantCta')}</span>
                        <span className="transition-transform duration-200 group-hover:translate-x-[5px]">
                          →
                        </span>
                      </Link>
                    </MagneticButton>
                  </div>
                </div>
              </motion.div>

              {/* Right Column: Dark Green Container with 2 Stat Badges */}
              <motion.div
                initial={{ opacity: 0, y: 90, rotate: -4, scale: 0.92 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.1 }}
                whileHover={{ y: -12, scale: 1.02 }}
                className="lg:col-span-6 rounded-[2rem] bg-[#0C2718] border border-transparent hover:border-[#B8E93E] text-white p-8 sm:p-12 flex flex-col justify-between shadow-2xl hover:shadow-[0_18px_40px_rgba(184,233,62,0.22)] relative overflow-hidden transition-all"
              >
                <div className="space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
                    {t('landing.resultBadge')}
                  </span>
                  <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                    {t('landing.resultTitle')}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                    {t('landing.resultDesc')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-8 border-t border-white/10 mt-8">
                  <div className="space-y-1">
                    <div className="text-3xl sm:text-5xl font-black text-[#C4F246]">
                      <AnimatedCounter target={15} suffix="%" />
                    </div>
                    <p className="text-xs text-white/80">{t('landing.resultStat1Desc')}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-3xl sm:text-5xl font-black text-[#C4F246]">
                      {t('landing.resultStat2Value')}
                    </div>
                    <p className="text-xs text-white/80">{t('landing.resultStat2Desc')}</p>
                  </div>
                </div>
              </motion.div>
            </section>

            {/* ============================================================== */}
            {/* 5. BENEFITS GRID: 6 CLEAN CARDS (IMAGE 5)                      */}
            {/* ============================================================== */}
            <section ref={benefitsRef} className="relative overflow-hidden space-y-10 py-4">
              <motion.div
                style={{ x: benefitsWatermarkX }}
                className="pointer-events-none select-none absolute top-4 left-0 whitespace-nowrap font-black text-6xl sm:text-8xl tracking-tighter text-[#112D1C] opacity-[0.06] will-change-transform"
                aria-hidden="true"
              >
                KRISHIMITRA • LIVE MANDI • AI CROP DOCTOR • KRISHIMITRA • LIVE MANDI
              </motion.div>
              <div className="relative z-10 space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
                  {t('landing.whyBadge')}
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
                  {t('landing.whyTitle')}
                </h2>
              </div>

              <motion.div
                variants={benefitsContainerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
              >
                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    ⚡
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b1Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b1Desc')}</p>
                </SpotlightCard>

                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    🌿
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b2Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b2Desc')}</p>
                </SpotlightCard>

                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    📈
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b3Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b3Desc')}</p>
                </SpotlightCard>

                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    📍
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b4Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b4Desc')}</p>
                </SpotlightCard>

                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    🌾
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b5Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b5Desc')}</p>
                </SpotlightCard>

                <SpotlightCard variants={benefitItemVariants} className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
                    🌐
                  </div>
                  <h3 className="font-bold text-lg text-[#112417] mt-3">{t('landing.b6Title')}</h3>
                  <p className="text-xs text-[#5B6C5D] leading-relaxed mt-1.5">{t('landing.b6Desc')}</p>
                </SpotlightCard>
              </motion.div>
            </section>
          </div>

          {/* ============================================================== */}
          {/* 6. FULL-BLEED READY TO GROW BANNER (EDGE-TO-EDGE, NO GAPS)     */}
          {/* ============================================================== */}
          <section ref={bannerRef} className="w-full px-2 sm:px-4 my-16 sm:my-24">
            <motion.div
              style={{ scale: bannerScale, borderRadius: bannerRadius }}
              className="relative w-full overflow-hidden text-white will-change-transform shadow-2xl"
            >
              {/* Full-bleed background image with scroll parallax */}
              <motion.div
                style={{ y: bannerImgY }}
                className="absolute -inset-y-12 inset-x-0 pointer-events-none will-change-transform"
              >
                <Image
                  src="/images/aerial-field.jpg"
                  alt="Golden sunset agricultural crop field"
                  fill
                  className="object-cover object-center"
                  sizes="100vw"
                />
              </motion.div>
              {/* Dark left-side gradient overlay for high contrast readability */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20 pointer-events-none"
                aria-hidden="true"
              />

              {/* Centered inner content container aligned with page grid */}
              <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24">
                <div className="max-w-xl space-y-6">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-[#C4F246] text-[#0C2718] font-bold text-xs uppercase tracking-wider shadow-sm">
                    {t('landing.readyBadge')}
                  </span>
                  <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-sm">
                    {t('landing.readyTitle')}
                  </h2>
                  <div className="pt-2">
                    <MagneticButton>
                      <Link
                        href="/todays-rates"
                        className="inline-flex items-center gap-2 px-8 py-3.5 sm:py-4 rounded-xl bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-extrabold text-sm sm:text-base shadow-lg shadow-[#C4F246]/25 hover:shadow-[#C4F246]/40 transition-all"
                      >
                        <span>{t('landing.readyCta')}</span>
                        <span className="transition-transform duration-200 group-hover:translate-x-[5px]">
                          →
                        </span>
                      </Link>
                    </MagneticButton>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* ============================================================== */}
          {/* 7. FREQUENTLY ASKED QUESTIONS (IMAGE 7)                        */}
          {/* ============================================================== */}
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
            <section className="space-y-8 max-w-4xl mx-auto" id="faq">
              <div className="text-center">
                <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
                  {t('landing.faqTitle')}
                </h2>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white border border-stone-200 overflow-hidden transition-all shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full text-left px-6 py-4 flex items-center justify-between text-sm sm:text-base font-bold text-[#112417] hover:bg-stone-50 transition-colors cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-colors ${isOpen ? 'bg-[#C4F246] text-[#0C2718]' : 'bg-stone-100 text-stone-700'
                            }`}
                        >
                          ▼
                        </motion.span>
                      </button>
                      {/* AnimatePresence animates height/opacity smoothly when accordion items mount/unmount */}
                <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-[#5B6C5D] leading-relaxed border-t border-stone-100 bg-stone-50/50">
                              {faq.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* ============================================================== */}
          {/* 8. FULL-BLEED COMPACT KRISHIMITRA FOOTER                       */}
          {/* ============================================================== */}
          <footer className="w-full bg-[#0d2415] text-white m-0 p-0 border-t border-white/10">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {/* 4-Column Navigation Grid (Balanced with 1.4fr on Column 1) */}
              <div className="py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-8 lg:gap-10 text-xs sm:text-sm text-white/70">
                {/* Column 1: Brand & Trust */}
                <div className="space-y-3">
                  <KrishiMitraLogo theme="dark" size="sm" />
                  <p className="text-[#b9e937] font-bold text-xs tracking-wide">
                    {t('landing.footerTagline')}
                  </p>
                  <p className="text-white/70 text-xs leading-relaxed max-w-sm">
                    {t('landing.footerDesc')}
                  </p>
                  <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 text-white/80 font-medium">
                      <span>📞 {t('landing.footerHelpline')}</span>
                      <span className="text-white font-mono font-semibold">1800-XXX-XXXX</span>
                      <span className="text-[10px] text-white/50">{t('landing.footerTollFree')}</span>
                    </div>
                    <div>
                      <a
                        href="https://wa.me/911800000000"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#b9e937] hover:text-[#c9f548] font-semibold transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.26-2.42 5.82a8.18 8.18 0 0 1-5.82 2.41h-.01c-1.43 0-2.82-.38-4.04-1.1l-.29-.17-3.11.82.83-3.03-.19-.3a8.21 8.21 0 0 1-1.26-4.45c0-4.54 3.7-8.24 8.24-8.24m4.52 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.25-1.5-1.4-1.75-.14-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.44 1.03 2.61c.13.17 1.77 2.7 4.29 3.78.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.12-.22-.19-.47-.32z" />
                        </svg>
                        <span>{t('landing.footerWhatsapp')}</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Column 2: Services */}
                <div className="space-y-3">
                  <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">
                    {t('landing.footerServices')}
                  </h4>
                  <ul className="space-y-2 text-white/75">
                    <li><Link href="/mandi-prices" className="hover:text-[#b9e937] transition-colors">{t('nav.mandiPrices')}</Link></li>
                    <li><Link href="/crop-doctor" className="hover:text-[#b9e937] transition-colors">{t('nav.doctor')}</Link></li>
                    <li><Link href="/crop-suggestions" className="hover:text-[#b9e937] transition-colors">{t('nav.cropSuggestions')}</Link></li>
                    <li><Link href="/nearby-mandis" className="hover:text-[#b9e937] transition-colors">{t('nav.nearbyMandis')}</Link></li>
                  </ul>
                </div>

                {/* Column 3: Resources */}
                <div className="space-y-3">
                  <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">
                    {t('landing.footerResources')}
                  </h4>
                  <ul className="space-y-2 text-white/75">
                    <li><Link href="/about" className="hover:text-[#b9e937] transition-colors">{t('landing.footerAbout')}</Link></li>
                    <li><Link href="/schemes" className="hover:text-[#b9e937] transition-colors">{t('landing.footerSchemes')}</Link></li>
                    <li><Link href="/#stories" className="hover:text-[#b9e937] transition-colors">{t('landing.footerStories')}</Link></li>
                    <li><Link href="/#faq" className="hover:text-[#b9e937] transition-colors">{t('landing.footerHelp')}</Link></li>
                  </ul>
                </div>

                {/* Column 4: Account */}
                <div className="space-y-3">
                  <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">
                    {t('landing.footerAccount')}
                  </h4>
                  <ul className="space-y-2 text-white/75">
                    <li><Link href="/login" className="hover:text-[#b9e937] transition-colors">{t('common.farmerPortal')}</Link></li>
                    <li><Link href="/signup" className="hover:text-[#b9e937] transition-colors">{t('landing.footerCreateAccount')}</Link></li>
                    <li>
                      <Link href="/api/health" className="inline-flex items-center hover:text-[#b9e937] transition-colors">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-2" />
                        {t('landing.footerSystemStatus')}
                      </Link>
                    </li>
                    <li><Link href="/terms" className="hover:text-[#b9e937] transition-colors">{t('landing.footerPrivacy')}</Link></li>
                  </ul>
                </div>
              </div>

              {/* 3. Slim Bottom Copyright Bar (No Language Switcher) */}
              <div className="py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
                <p>{t('landing.footerCopyright')}</p>

                {/* Social SVG Icons */}
                <div className="flex items-center gap-2.5">
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#b9e937] text-white hover:text-[#0d2415] flex items-center justify-center transition-all hover:scale-105"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                    </svg>
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#b9e937] text-white hover:text-[#0d2415] flex items-center justify-center transition-all hover:scale-105"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.79v8.37H6.46v-8.37M7.86 6.2a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24z" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X (formerly Twitter)"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#b9e937] text-white hover:text-[#0d2415] flex items-center justify-center transition-all hover:scale-105"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://youtube.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#b9e937] text-white hover:text-[#0d2415] flex items-center justify-center transition-all hover:scale-105"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </footer>
        </main>
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
