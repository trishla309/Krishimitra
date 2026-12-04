import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import NearbyMandisView from '@/components/nearby/NearbyMandisView';
import { getNearbyMandisAndInsights } from '@/services/nearbyMandiService';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Best Mandi Near Me | KrishiMitra',
  description: 'Discover nearby APMCs, compare modal rates, and view transparent price spreads.',
};

export default async function PublicBestMandiPage() {
  const initialData = await getNearbyMandisAndInsights({
    state: 'Punjab',
    district: 'Ludhiana',
    sortBy: 'relevance',
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F3E8] text-[#1F2A20]">
      <Navbar theme="light" />
      <div className="flex-1">
        <NearbyMandisView initialData={initialData} user={null} farmProfile={null} />
      </div>
      <Footer />
    </div>
  );
}
