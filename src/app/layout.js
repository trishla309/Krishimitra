import './globals.css';
import { cookies } from 'next/headers';
// next/font/google self-hosts Google Fonts at build time with zero layout shift
import { Outfit } from 'next/font/google';
import { LanguageProvider } from '@/i18n/LanguageContext';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-outfit', // Exposes font as a CSS custom property for components
});

// Next.js App Router metadata API sets HTML <title> and <meta> tags on the server
export const metadata = {
  title: 'KrishiMitra | Krishi Mandi Price Prediction & Crop Suggestion Platform',
  description: 'AI-driven agricultural decision support platform for farmers and mandi traders.',
};

// RootLayout is an async Server Component that wraps every page in the app
export default async function RootLayout({ children }) {
  // cookies() reads the HTTP request cookies on the server before rendering HTML
  const cookieStore = await cookies();
  const locale = cookieStore.get('km_locale')?.value || 'en';

  return (
    <html lang={locale} className={`scroll-smooth ${outfit.variable}`}>
      <body className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] antialiased selection:bg-[#D9A441]/30 overflow-x-hidden">
        {/* LanguageProvider (Client Component) shares i18n state across the whole app */}
        <LanguageProvider initialLocale={locale}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
