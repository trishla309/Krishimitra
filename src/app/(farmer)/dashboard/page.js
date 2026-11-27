import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import MandiPrice from '@/models/MandiPrice';
import DashboardContent from '@/components/dashboard/DashboardContent';
import { getNearbyMandisAndInsights } from '@/services/nearbyMandiService';
import { escapeRegex } from '@/lib/utils';

export const metadata = {
  title: 'Farmer Dashboard | KrishiMitra',
  description: '10-Second Morning Farmer Briefing — Today’s crop rates, best local mandi, and monthly farm tasks.',
};

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) {
    redirect('/login');
  }

  await connectDB();

  const [user, farmProfile] = await Promise.all([
    User.findById(session.userId).select('-password').lean(),
    FarmProfile.findOne({ user: session.userId }).lean(),
  ]);

  if (!user) {
    redirect('/login');
  }

  const isProfileComplete = Boolean(
    farmProfile?.state && farmProfile?.district && farmProfile?.farmArea
  );

  const savedCrops =
    Array.isArray(farmProfile?.currentCrops) && farmProfile.currentCrops.length > 0
      ? farmProfile.currentCrops.slice(0, 4)
      : ['Wheat', 'Paddy', 'Mustard', 'Potato'];

  const stateRegex = farmProfile?.state ? new RegExp(`^${escapeRegex(farmProfile.state.trim())}$`, 'i') : null;
  const districtRegex = farmProfile?.district ? new RegExp(`^${escapeRegex(farmProfile.district.trim())}$`, 'i') : null;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Priority #1: Live latest modal prices strictly for the farmer's saved crops
  // Prioritize fresh records from the last 7 days before falling back to older dates
  const fetchSavedCropPricesPromise = Promise.all(
    savedCrops.map(async (cropName) => {
      try {
        const commRegex =
          cropName.toLowerCase() === 'paddy'
            ? /^(Paddy|Paddy\(Dhan\)\(Common\)|Rice)$/i
            : new RegExp(`^${escapeRegex(cropName.trim())}$`, 'i');

        let doc = null;
        // 1. Fresh (last 7 days) in district
        if (stateRegex && districtRegex) {
          doc = await MandiPrice.findOne({
            commodity: commRegex,
            state: stateRegex,
            district: districtRegex,
            arrivalDate: { $gte: sevenDaysAgo },
          })
            .sort({ arrivalDate: -1, retrievedAt: -1 })
            .lean();
        }
        // 2. Fresh (last 7 days) in state
        if (!doc && stateRegex) {
          doc = await MandiPrice.findOne({
            commodity: commRegex,
            state: stateRegex,
            arrivalDate: { $gte: sevenDaysAgo },
          })
            .sort({ arrivalDate: -1, retrievedAt: -1 })
            .lean();
        }
        // 3. Fallback: latest available in district
        if (!doc && stateRegex && districtRegex) {
          doc = await MandiPrice.findOne({
            commodity: commRegex,
            state: stateRegex,
            district: districtRegex,
          })
            .sort({ arrivalDate: -1, retrievedAt: -1 })
            .lean();
        }
        // 4. Fallback: latest available in state
        if (!doc && stateRegex) {
          doc = await MandiPrice.findOne({
            commodity: commRegex,
            state: stateRegex,
          })
            .sort({ arrivalDate: -1, retrievedAt: -1 })
            .lean();
        }
        // 5. Fallback: latest available nationally
        if (!doc) {
          doc = await MandiPrice.findOne({ commodity: commRegex })
            .sort({ arrivalDate: -1, retrievedAt: -1 })
            .lean();
        }

        if (!doc) {
          return { crop: cropName, isAvailable: false };
        }

        const arrivalTime = doc.arrivalDate ? new Date(doc.arrivalDate).getTime() : 0;
        const isOlderRate = arrivalTime > 0 && arrivalTime < sevenDaysAgo.getTime();

        return {
          crop: cropName,
          isAvailable: true,
          _id: doc._id.toString(),
          commodity: doc.commodity,
          market: doc.market,
          district: doc.district,
          state: doc.state,
          modalPrice: doc.modalPrice,
          perKgPrice: typeof doc.modalPrice === 'number' ? Number((doc.modalPrice / 100).toFixed(2)) : null,
          arrivalDate: doc.arrivalDate ? doc.arrivalDate.toISOString().split('T')[0] : null,
          isOlderRate,
        };
      } catch {
        return { crop: cropName, isAvailable: false };
      }
    })
  );

  // Priority #2: Best Local Mandi Today via getNearbyMandisAndInsights
  const fetchNearbyPromise = (async () => {
    try {
      return await getNearbyMandisAndInsights({
        userId: session.userId,
        state: farmProfile?.state,
        district: farmProfile?.district,
        commodity: savedCrops[0] || 'Wheat',
        sortBy: 'relevance',
      });
    } catch {
      return null;
    }
  })();

  const [savedCropPrices, nearbyPreview] = await Promise.all([
    fetchSavedCropPricesPromise,
    fetchNearbyPromise,
  ]);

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
    <DashboardContent
      user={serializableUser}
      farmProfile={serializableProfile}
      isProfileComplete={isProfileComplete}
      savedCropPrices={savedCropPrices}
      nearbyPreview={nearbyPreview}
    />
  );
}
