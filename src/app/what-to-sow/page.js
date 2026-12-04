import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CropSuggestionView from '@/components/crops/CropSuggestionView';
import { generateCropSuggestions } from '@/services/cropSuggestionService';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'What to Sow? — Crop Suggestions | KrishiMitra',
  description: 'Scientifically matched crop recommendations tailored to soil, irrigation, and season.',
};

export default async function PublicWhatToSowPage() {
  const initialData = await generateCropSuggestions({
    state: 'Punjab',
    district: 'Ludhiana',
    farmArea: 5,
    farmAreaUnit: 'acre',
    soilType: 'Alluvial',
    irrigationSource: 'Borewell / Tube well',
    farmingSeason: 'Rabi (Winter)',
    currentCrops: ['Paddy'],
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F3E8] text-[#1F2A20]">
      <Navbar theme="light" />
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span>
            🌱 <strong>Sample Preview (Ludhiana, Punjab • Rabi)</strong> — Create your free farm profile to personalize recommendations for your land.
          </span>
          <Link
            href="/signup"
            className="px-3.5 py-1.5 rounded-lg bg-[#245A3A] text-white font-semibold text-xs hover:bg-[#1a442b] transition-colors"
          >
            Personalize My Farm
          </Link>
        </div>
      </div>
      <div className="flex-1">
        <CropSuggestionView initialData={initialData} user={null} />
      </div>
      <Footer />
    </div>
  );
}
