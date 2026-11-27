import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import ProfileContent from '@/components/profile/ProfileContent';

export const metadata = {
  title: 'Profile & Settings | KrishiMitra',
  description: 'Manage your farmer account credentials and language settings.',
};

export default async function ProfilePage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
  ]);
  if (!user) redirect('/login');

  const serializableProfile = farmProfile
    ? {
      ...farmProfile,
      _id: farmProfile._id.toString(),
      user: farmProfile.user.toString(),
      createdAt: farmProfile.createdAt?.toISOString(),
      updatedAt: farmProfile.updatedAt?.toISOString(),
    }
    : null;

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  return (
    <ProfileContent
      user={serializableUser}
      farmProfile={serializableProfile}
    />
  );
}
