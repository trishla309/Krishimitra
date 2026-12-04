import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CropDoctorView from '@/components/doctor/CropDoctorView';

export const metadata = {
  title: 'AI Crop Doctor | KrishiMitra',
  description: 'AI-assisted crop disease and pest diagnosis from field photographs with ICAR-verified remedies.',
};

export default function PublicCropDoctorPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F3E8] text-[#1F2A20]">
      <Navbar theme="light" />
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span>
            🌿 <strong>AI Crop Doctor Preview</strong> — Sign in to upload live field photos and save your diagnosis history.
          </span>
          <Link
            href="/login"
            className="px-3.5 py-1.5 rounded-lg bg-[#245A3A] text-white font-semibold text-xs hover:bg-[#1a442b] transition-colors"
          >
            Sign In to Analyze
          </Link>
        </div>
      </div>
      <main className="flex-1">
        <CropDoctorView user={null} farmProfile={null} />
      </main>
      <Footer />
    </div>
  );
}
