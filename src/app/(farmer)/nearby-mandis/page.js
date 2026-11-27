import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import NearbyMandisView from '@/components/nearby/NearbyMandisView';
import { getNearbyMandisAndInsights } from '@/services/nearbyMandiService';

export const metadata = {
  title: 'Nearby Mandis & Selling Insights | KrishiMitra',
  description: 'Discover nearby APMCs, compare modal rates, and view transparent price spreads for your farm crops.',
};

export default async function NearbyMandisPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile, initialData] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
    getNearbyMandisAndInsights({
      userId: session.userId,
      sortBy: 'relevance',
    }),
  ]);

  if (!user) redirect('/login');

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  const serializableProfile = farmProfile
    ? {
      ...farmProfile,
      _id: farmProfile._id.toString(),
      user: farmProfile.user.toString(),
      createdAt: farmProfile.createdAt?.toISOString(),
      updatedAt: farmProfile.updatedAt?.toISOString(),
    }
    : null;

  return (
    <NearbyMandisView
      initialData={initialData}
      user={serializableUser}
      farmProfile={serializableProfile}
    />
  );
}
