import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import PricePredictionView from '@/components/prediction/PricePredictionView';
import { evaluatePredictionReadiness } from '@/services/predictionService';

export const metadata = {
  title: 'Sell or Store? | KrishiMitra',
  description: 'Future 7–30 day mandi price outlook and Sell Now vs. Store/Hold advice.',
};

export default async function PricePredictionPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile, initialReadiness] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
    evaluatePredictionReadiness(),
  ]);
  if (!user) redirect('/login');

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  const defaultCrop = farmProfile?.currentCrops?.[0] || 'Wheat';

  return (
    <PricePredictionView
      initialReadiness={initialReadiness}
      user={serializableUser}
      defaultCrop={defaultCrop}
    />
  );
}
