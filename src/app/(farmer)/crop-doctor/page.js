import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import CropDoctorView from '@/components/doctor/CropDoctorView';

export const metadata = {
  title: 'AI Crop Photo Check | KrishiMitra',
  description: 'AI-assisted crop disease and pest diagnosis from field photographs with ICAR-verified remedies.',
};

export default async function CropDoctorPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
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
    <main className="flex-1">
      <CropDoctorView user={serializableUser} farmProfile={serializableProfile} />
    </main>
  );
}

