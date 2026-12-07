import './globals.css';
import { cookies } from 'next/headers';
import { Outfit } from 'next/font/google';
import { LanguageProvider } from '@/i18n/LanguageContext';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-outfit',
});

export const metadata = {
  title: 'KrishiMitra | Krishi Mandi Price Prediction & Crop Suggestion Platform',
  description: 'AI-driven agricultural decision support platform for farmers and mandi traders.',
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const locale = cookieStore.get('km_locale')?.value || 'en';

  return (
    <html lang={locale} className={`scroll-smooth ${outfit.variable}`}>
      <body className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] antialiased selection:bg-[#D9A441]/30 overflow-x-hidden">
        <LanguageProvider initialLocale={locale}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
