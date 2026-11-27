import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import FarmProfileForm from '@/components/farm/FarmProfileForm';
import FarmHeader from '@/components/farm/FarmHeader';

export const metadata = {
  title: 'My Farm Profile | KrishiMitra',
  description: 'Manage your farm location, soil type, irrigation, and crop preferences on KrishiMitra.',
};

export default async function MyFarmPage() {
  const session = await getCurrentSession();

  if (!session || !session.userId) {
    redirect('/login');
  }

  await connectDB();

  // Fetch user and farm profile concurrently in parallel
  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
  ]);

  if (!user) {
    redirect('/login');
  }

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  // Convert MongoDB ObjectId/dates to plain JSON serializable objects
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
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <FarmHeader />

      {/* Farm Profile Form */}
      <FarmProfileForm initialProfile={serializableProfile} />
    </main>
  );
}

