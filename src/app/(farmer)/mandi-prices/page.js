import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import MandiPriceTable from '@/components/mandi/MandiPriceTable';
import { queryMandiPrices } from '@/services/mandiService';

export const metadata = {
  title: "Today's Rates | KrishiMitra",
  description: 'Fast daily APMC mandi rate board for crops in your district and state.',
};

export default async function MandiPricesPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) redirect('/login');

  await connectDB();
  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
  ]);
  if (!user) redirect('/login');

  const defaultState = farmProfile?.state || '';
  const defaultDistrict = farmProfile?.district || '';

  let initialData = await queryMandiPrices({
    state: defaultState,
    district: defaultDistrict,
    page: 1,
    limit: 20,
  });

  // Fallback to state-wide if no records exist in the saved district
  let activeDistrict = defaultDistrict;
  if (defaultDistrict && (!initialData.records || initialData.records.length === 0)) {
    activeDistrict = '';
    initialData = await queryMandiPrices({
      state: defaultState,
      district: '',
      page: 1,
      limit: 20,
    });
  }

  return (
    <MandiPriceTable
      initialData={initialData}
      initialState={defaultState}
      initialDistrict={activeDistrict}
    />
  );
}
