import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import CropSuggestionView from '@/components/crops/CropSuggestionView';
import { getCropSuggestionsForUser } from '@/services/cropSuggestionService';

export const metadata = {
  title: 'Agronomic Crop Suggestions | KrishiMitra',
  description: 'Scientifically matched crop recommendations tailored to your farm soil, irrigation, and season.',
};

export default async function CropSuggestionsPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, initialData] = await Promise.all([
    User.findById(session.userId).lean(),
    getCropSuggestionsForUser(session.userId),
  ]);
  if (!user) redirect('/login');

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  return <CropSuggestionView initialData={initialData} user={serializableUser} />;
}
