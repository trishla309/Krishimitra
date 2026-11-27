import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import PriceTrendsChart from '@/components/mandi/PriceTrendsChart';

export const metadata = {
  title: 'Past Price Graph | KrishiMitra',
  description: 'Historical mandi price movement line chart for your crop and local mandi.',
};

export default async function PriceTrendsPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
  ]);
  if (!user) redirect('/login');

  const defaultCommodity = farmProfile?.currentCrops?.[0] || 'Wheat';
  const defaultState = farmProfile?.state || 'Punjab';
  const defaultDistrict = farmProfile?.district || '';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <PriceTrendsChart
        defaultCommodity={defaultCommodity}
        defaultState={defaultState}
        defaultDistrict={defaultDistrict}
      />
    </main>
  );
}
