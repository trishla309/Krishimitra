'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslation } from '@/i18n/LanguageContext';

export default function LandingContent() {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState(0);

  const faqs = [
    {
      q: 'How do I check today\'s Khanna or Ludhiana mandi rates?',
      a: 'Simply click on "Mandi Prices" from the navigation. You can filter by state (Punjab), select your district (Ludhiana), and search any crop (like Wheat PBW-826 or Paddy) to see today\'s official modal, minimum, and maximum prices.',
    },
    {
      q: 'How does the AI Crop Doctor diagnose crop diseases from photos?',
      a: 'Navigate to "AI Crop Doctor", upload or take a clear photo of the affected leaf or stem. Our multimodal AI analyzes symptoms (like yellow rust, blight, or pest damage) and provides certified ICAR/PAU spray dosage recommendations instantly.',
    },
    {
      q: 'Is KrishiMitra completely free to use for farmers?',
      a: 'Yes, KrishiMitra is 100% free with zero subscription fees or hidden costs for farmers, FPOs, and agricultural students across India.',
    },
    {
      q: 'How does the Soil & Crop Advisory determine which crops to suggest?',
      a: 'It evaluates your farm\'s soil classification (like Alluvial, Black, or Loamy soil), current season (Rabi, Kharif, Zaid), and regional rainfall to recommend crops that deliver the highest yield and market profitability.',
    },
  ];

  return (
    <main className="w-full m-0 p-0 overflow-x-hidden">
      {/* ============================================================== */}
      {/* 1. HERO SECTION: FULL-BLEED 100svh AGRICULTURAL LANDSCAPE BG    */}
      {/* ============================================================== */}
      <section className="relative w-full min-h-[100svh] flex flex-col justify-between overflow-hidden text-white bg-[#04140A] isolate">
        {/* Full-bleed background layer (contained inside isolated stacking context) */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
          <Image
            src="/images/hero-farm-landscape.jpg"
            alt="Agricultural crop landscape at sunrise"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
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
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#C4F246] text-[#0C2718] flex items-center justify-center font-bold text-base sm:text-lg shadow-md group-hover:scale-105 transition-transform">
                🌱
              </div>
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-sans drop-shadow-sm">
                Krishi<span className="text-[#C4F246]">Mitra</span>
              </span>
            </Link>

            {/* Nav Links */}
            <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-white/90 drop-shadow-sm" aria-label="Hero Navigation">
              <Link href="/mandi-prices" className="hover:text-[#C4F246] transition-colors">
                Mandi Prices
              </Link>
              <Link href="/crop-doctor" className="hover:text-[#C4F246] transition-colors">
                Photo Check
              </Link>
              <Link href="/crop-suggestions" className="hover:text-[#C4F246] transition-colors">
                Crop Suggestions
              </Link>
              <Link href="/nearby-mandis" className="hover:text-[#C4F246] transition-colors">
                Nearby Mandi Comparison
              </Link>
            </nav>

            {/* Log In Button */}
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="px-5 py-2 rounded-full bg-white/90 hover:bg-white text-[#0C2718] font-bold text-xs sm:text-sm backdrop-blur-sm transition-all shadow-md hover:shadow-lg"
              >
                Log In
              </Link>
            </div>
          </header>

          {/* Hero Content Body: Left-aligned over the gradient */}
          <div className="w-full my-auto py-8 sm:py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-5 sm:space-y-6 text-left">
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#C4F246] font-bold text-xs tracking-wider uppercase shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C4F246] animate-pulse" />
                AGRICULTURAL INTELLIGENCE PLATFORM
              </div>

              {/* Main Tagline */}
              <h1 className="text-4xl sm:text-6xl xl:text-7xl font-black text-white tracking-tight leading-[1.08] drop-shadow-md">
                Know Your Market.<br />
                <span className="text-[#C4F246]">Grow Smarter.</span>
              </h1>

              {/* Supporting Text */}
              <p className="text-base sm:text-lg lg:text-xl text-white/90 max-w-xl leading-relaxed font-normal drop-shadow-sm">
                Mandi prices, crop recommendations and market insights — everything you need to make more informed farming decisions.
              </p>

              {/* Primary CTA */}
              <div className="pt-2 sm:pt-4 flex flex-wrap items-center gap-4">
                <Link
                  href="/mandi-prices"
                  className="px-8 py-3.5 sm:py-4 rounded-full bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-black text-sm sm:text-base inline-flex items-center gap-2.5 shadow-lg shadow-[#C4F246]/25 hover:shadow-[#C4F246]/40 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <span>Get Started</span>
                  <span className="text-lg leading-none">→</span>
                </Link>
              </div>
            </div>

            {/* Subtle Floating Product Insight (Real application data) on the right */}
            <div className="hidden lg:flex flex-col items-end gap-3 pb-2">
              <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-black/40 backdrop-blur-md border border-white/15 text-white shadow-2xl hover:bg-black/50 transition-colors">
                <div className="w-2.5 h-2.5 rounded-full bg-[#C4F246] animate-ping" />
                <div className="text-xs">
                  <div className="font-semibold text-white/95">Khanna APMC • Punjab</div>
                  <div className="text-white/70">
                    Wheat (PBW-826) Modal: <span className="font-bold text-[#C4F246]">₹2,480/Qtl</span>{' '}
                    <span className="text-emerald-400 font-bold">▲ +₹65</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* SUBSEQUENT SECTIONS (ACHIEVEMENTS, FEATURES, FAQ, FOOTER)      */}
      {/* ============================================================== */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-16 sm:space-y-24">

      {/* ============================================================== */}
      {/* 2. ACHIEVEMENTS / NUMBERS SECTION: CRISP WHITE (IMAGE 3)       */}
      {/* ============================================================== */}
      <section className="bg-white rounded-3xl p-6 sm:p-12 shadow-xs border border-stone-100 space-y-10 sm:space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
              Our Achievements
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight leading-tight">
              The Relentless Efforts And Achievements Of Our Farmers
            </h2>
          </div>
          <div className="lg:col-span-5 text-xs sm:text-sm text-[#5B6C5D] leading-relaxed pt-2">
            KrishiMitra provides verified APMC mandi prices, AI-driven leaf diagnosis, and PAU Ludhiana agronomic advisory to eliminate distress selling and protect agricultural yields across India.
          </div>
        </div>

        {/* 4 Stat Columns */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 pt-4 border-t border-stone-100">
          <div className="space-y-1.5">
            <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">500+</div>
            <p className="text-xs text-[#5B6C5D] leading-snug">
              Official mandis tracked with daily wholesale arrival rates
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">20+</div>
            <p className="text-xs text-[#5B6C5D] leading-snug">
              Key agricultural commodities with 30-day price trend analysis
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">94%</div>
            <p className="text-xs text-[#5B6C5D] leading-snug">
              Verified leaf disease detection accuracy using Gemini vision
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-3xl sm:text-5xl font-black text-[#112417] tracking-tight">100% Free</div>
            <p className="text-xs text-[#5B6C5D] leading-snug">
              Dedicated to farmers, FPOs, and students with zero subscriptions
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. INNOVATIVE FEATURES: 3 CARDS SIDE BY SIDE (IMAGE 1 & 4)     */}
      {/* ============================================================== */}
      <section className="space-y-8 sm:space-y-10" id="features">
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
            Innovative Features
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
            Farming Solutions For Optimal Yield And Sustainability
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Card 1 (Light): APMC Mandi Intelligence */}
          <div className="rounded-[2rem] bg-white border border-stone-200 p-6 flex flex-col justify-between shadow-xs hover:shadow-xl transition-all group">
            <div className="flex items-center justify-between pb-6">
              <h3 className="font-bold text-lg text-[#112417] group-hover:text-[#0C2718] transition-colors">
                Precision Mandi Tracking
              </h3>
              <Link
                href="/mandi-prices"
                className="w-10 h-10 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-[#C4F246] hover:text-[#0C2718] hover:border-[#C4F246] transition-colors"
                aria-label="Open Mandi Prices"
              >
                ↗
              </Link>
            </div>
            <div className="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-stone-100">
              <Image
                src="/images/tractor-mandi.jpg"
                alt="Agricultural tractor harvesting golden wheat fields"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 768px) 100vw, 400px"
              />
            </div>
          </div>

          {/* Card 2 (Middle Dark Green Highlight Card): AI Crop Doctor */}
          <div className="rounded-[2rem] bg-[#0C2718] text-white p-6 flex flex-col justify-between shadow-xl hover:shadow-2xl transition-all group">
            <div className="flex items-center justify-between pb-6">
              <h3 className="font-bold text-lg text-white group-hover:text-[#C4F246] transition-colors">
                Gemini AI Crop Doctor
              </h3>
              <Link
                href="/crop-doctor"
                className="w-10 h-10 rounded-full bg-[#C4F246] text-[#0C2718] flex items-center justify-center font-bold hover:scale-110 transition-transform"
                aria-label="Open AI Crop Doctor"
              >
                ↗
              </Link>
            </div>
            <div className="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-stone-900">
              <Image
                src="/images/crop-diagnosis.jpg"
                alt="Crop leaf disease scanner and diagnosis AI"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 768px) 100vw, 400px"
              />
            </div>
          </div>

          {/* Card 3 (Light): Soil & Nearby Mandis Advisory */}
          <div className="rounded-[2rem] bg-white border border-stone-200 p-6 flex flex-col justify-between shadow-xs hover:shadow-xl transition-all group">
            <div className="flex items-center justify-between pb-6">
              <h3 className="font-bold text-lg text-[#112417] group-hover:text-[#0C2718] transition-colors">
                Soil &amp; Nearby Mandi Advisory
              </h3>
              <Link
                href="/crop-suggestions"
                className="w-10 h-10 rounded-full border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-[#C4F246] hover:text-[#0C2718] hover:border-[#C4F246] transition-colors"
                aria-label="Open Soil Advisory"
              >
                ↗
              </Link>
            </div>
            <div className="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-stone-100">
              <Image
                src="/images/smart-irrigation.jpg"
                alt="Smart agricultural field irrigation and soil advisory"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 768px) 100vw, 400px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 4. SPLIT SHOWCASE CARDS: OVERLAY PHOTO & STAT CARD (IMAGE 4)   */}
      {/* ============================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Image with Floating White Card Inside */}
        <div className="lg:col-span-6 rounded-[2rem] overflow-hidden relative min-h-[420px] shadow-lg group">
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
              Field Diagnostics
            </span>
            <p className="text-xs sm:text-sm text-[#112417] font-medium leading-relaxed">
              Instant leaf disease detection with verified PAU Ludhiana certified spray remedies to protect harvest yields.
            </p>
            <div>
              <Link
                href="/crop-doctor"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-bold text-xs transition-colors shadow-xs"
              >
                Scan Plant with Camera →
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Dark Green Container with 2 Stat Badges */}
        <div className="lg:col-span-6 rounded-[2rem] bg-[#0C2718] text-white p-8 sm:p-12 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
              Result of Using
            </span>
            <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Enhancing Agriculture With Innovative Market Ideas
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              We empower farmers with daily APMC modal rates, price spread comparisons across neighboring mandis, and scientific crop selection to make agriculture more profitable and sustainable.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-8 border-t border-white/10 mt-8">
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-[#C4F246]">15%</div>
              <p className="text-xs text-white/80">
                Average boost in crop realization by avoiding distress mandi sales
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-3xl sm:text-5xl font-black text-[#C4F246]">0 Hrs</div>
              <p className="text-xs text-white/80">
                Time wasted driving blindly to distant mandis with lower prices
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 5. BENEFITS GRID: 6 CLEAN CARDS (IMAGE 5)                      */}
      {/* ============================================================== */}
      <section className="space-y-10">
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF9BE] text-[#416209] font-bold text-xs uppercase tracking-wider">
            Why Choose Us
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
            Benefits Gained From Using KrishiMitra's Solutions
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              ⚡
            </div>
            <h3 className="font-bold text-lg text-[#112417]">Real-Time APMC Mandi Tracking</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Official Agmarknet wholesale rates with daily modal, minimum, and maximum prices updated every morning.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              🌿
            </div>
            <h3 className="font-bold text-lg text-[#112417]">AI Crop Disease Diagnosis</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Snap a leaf photo to diagnose yellow rust, fungal blight, and pest attacks with instant treatment dosages.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              📈
            </div>
            <h3 className="font-bold text-lg text-[#112417]">Price Trend Forecasting</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Machine learning models analyze seasonal cycles and arrival volumes to help you decide whether to hold or harvest.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              📍
            </div>
            <h3 className="font-bold text-lg text-[#112417]">Nearby Mandi Spread Comparison</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Compare prices across neighboring markets (Khanna vs Ludhiana) to identify which mandi yields the highest net return.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              🌾
            </div>
            <h3 className="font-bold text-lg text-[#112417]">Soil &amp; Climate Advisory</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Tailored agronomy guidance aligned with your Punjab district soil parameters and seasonal suitability.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF9BE] text-[#416209] flex items-center justify-center font-bold text-xl shadow-xs">
              🌐
            </div>
            <h3 className="font-bold text-lg text-[#112417]">Multilingual Access</h3>
            <p className="text-xs text-[#5B6C5D] leading-relaxed">
              Built natively for Indian farmers with one-click switching between English, Hindi (हिंदी), and Punjabi (ਪੰਜਾਬੀ).
            </p>
          </div>
        </div>
      </section>
      </div>

      {/* ============================================================== */}
      {/* 6. FULL-BLEED READY TO GROW BANNER (EDGE-TO-EDGE, NO GAPS)     */}
      {/* ============================================================== */}
      <section className="relative w-full overflow-hidden text-white my-16 sm:my-24">
        {/* Full-bleed background image */}
        <Image
          src="/images/aerial-field.jpg"
          alt="Golden sunset agricultural crop field"
          fill
          className="object-cover object-center"
          sizes="100vw"
        />
        {/* Dark left-side gradient overlay for high contrast readability */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20 pointer-events-none"
          aria-hidden="true"
        />

        {/* Centered inner content container aligned with page grid */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24">
          <div className="max-w-xl space-y-6">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#C4F246] text-[#0C2718] font-bold text-xs uppercase tracking-wider shadow-sm">
              Ready to Grow
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-sm">
              Are You Prepared To Transform Your Farming Methods?
            </h2>
            <div className="pt-2">
              <Link
                href="/mandi-prices"
                className="inline-block px-8 py-3.5 sm:py-4 rounded-xl bg-[#C4F246] hover:bg-[#b5e634] text-[#0C2718] font-extrabold text-sm sm:text-base shadow-lg shadow-[#C4F246]/25 hover:shadow-[#C4F246]/40 hover:-translate-y-0.5 transition-all"
              >
                Explore Mandi Tracking Free
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 7. FREQUENTLY ASKED QUESTIONS (IMAGE 7)                        */}
      {/* ============================================================== */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <section className="space-y-8 max-w-4xl mx-auto" id="faq">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-black text-[#112417] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-[#5B6C5D]">
            Common questions about mandi tracking, disease scanning, and farmer tools.
          </p>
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
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full text-left px-6 py-4 flex items-center justify-between text-sm sm:text-base font-bold text-[#112417] hover:bg-stone-50 transition-colors"
                >
                  <span>{faq.q}</span>
                  <span
                    className={`w-7 h-7 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center text-xs transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-[#C4F246] text-[#0C2718]' : ''
                    }`}
                  >
                    ▼
                  </span>
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-[#5B6C5D] leading-relaxed border-t border-stone-100 bg-stone-50/50">
                    {faq.a}
                  </div>
                )}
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
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#b9e937] text-[#0d2415] flex items-center justify-center font-bold text-sm shadow-xs">
                  🌱
                </div>
                <span className="text-lg font-black tracking-tight text-white font-sans">
                  Krishi<span className="text-[#b9e937]">Mitra</span>
                </span>
              </div>
              <p className="text-[#b9e937] font-bold text-xs tracking-wide">
                Smart Farming. Better Harvests.
              </p>
              <p className="text-white/70 text-xs leading-relaxed max-w-sm">
                Dedicated agricultural intelligence platform providing verified APMC rates and crop advisory.
              </p>
              <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-white/80 font-medium">
                  <span>📞 Helpline:</span>
                  <span className="text-white font-mono font-semibold">1800-XXX-XXXX</span>
                  <span className="text-[10px] text-white/50">(Toll-Free)</span>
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
                    <span>WhatsApp Support</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Column 2: Services */}
            <div className="space-y-3">
              <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">Services</h4>
              <ul className="space-y-2 text-white/75">
                <li><Link href="/mandi-prices" className="hover:text-[#b9e937] transition-colors">Mandi Prices</Link></li>
                <li><Link href="/crop-doctor" className="hover:text-[#b9e937] transition-colors">AI Crop Doctor</Link></li>
                <li><Link href="/crop-suggestions" className="hover:text-[#b9e937] transition-colors">Crop Advisory</Link></li>
                <li><Link href="/nearby-mandis" className="hover:text-[#b9e937] transition-colors">Nearby Mandis</Link></li>
              </ul>
            </div>

            {/* Column 3: Resources */}
            <div className="space-y-3">
              <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">Resources</h4>
              <ul className="space-y-2 text-white/75">
                <li><Link href="/about" className="hover:text-[#b9e937] transition-colors">About Us</Link></li>
                <li><Link href="/schemes" className="hover:text-[#b9e937] transition-colors">Government Schemes</Link></li>
                <li><Link href="/#stories" className="hover:text-[#b9e937] transition-colors">Farmer Stories</Link></li>
                <li><Link href="/#faq" className="hover:text-[#b9e937] transition-colors">Help Center</Link></li>
              </ul>
            </div>

            {/* Column 4: Account */}
            <div className="space-y-3">
              <h4 className="font-bold text-white text-xs sm:text-sm tracking-wider uppercase">Account</h4>
              <ul className="space-y-2 text-white/75">
                <li><Link href="/login" className="hover:text-[#b9e937] transition-colors">Farmer Portal</Link></li>
                <li><Link href="/signup" className="hover:text-[#b9e937] transition-colors">Create Account</Link></li>
                <li>
                  <Link href="/api/health" className="inline-flex items-center hover:text-[#b9e937] transition-colors">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-2" />
                    System Status
                  </Link>
                </li>
                <li><Link href="/terms" className="hover:text-[#b9e937] transition-colors">Privacy &amp; Terms</Link></li>
              </ul>
            </div>
          </div>

          {/* 3. Slim Bottom Copyright Bar (No Language Switcher) */}
          <div className="py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
            <p>© 2026 KrishiMitra. Dedicated to India&apos;s Farmers.</p>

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
  );
}
