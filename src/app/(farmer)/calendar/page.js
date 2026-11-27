import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import FarmingCalendarView from '@/components/calendar/FarmingCalendarView';

export const metadata = {
  title: 'Crop Farming Calendar | KrishiMitra',
  description: 'Month-by-month guide — what to sow, transplant, manage & harvest across India.',
};

export default async function CalendarPage() {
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
      <FarmingCalendarView user={serializableUser} farmProfile={serializableProfile} />
    </main>
  );
}

