import LandingContent from '@/components/home/LandingContent';
import connectDB from '@/lib/db';
import MandiPrice from '@/models/MandiPrice';

// ISR (Incremental Static Regeneration): caches the landing page HTML and refreshes it every 300s
export const revalidate = 300;

async function getFeaturedMandiRate() {
  try {
    await connectDB();

    // Prefer Khanna APMC / Punjab Wheat if available, otherwise any latest Punjab or national record
    // .lean() returns plain JS objects instead of heavy Mongoose documents so props can be serialized
    let records = await MandiPrice.find({
      market: /khanna/i,
      commodity: /wheat/i,
    })
      .sort({ arrivalDate: -1 })
      .limit(2)
      .select('market state commodity variety modalPrice arrivalDate')
      .lean();

    if (!records || records.length === 0) {
      records = await MandiPrice.find({ state: /punjab/i })
        .sort({ arrivalDate: -1 })
        .limit(2)
        .select('market state commodity variety modalPrice arrivalDate')
        .lean();
    }

    if (!records || records.length === 0) {
      records = await MandiPrice.find({})
        .sort({ arrivalDate: -1 })
        .limit(2)
        .select('market state commodity variety modalPrice arrivalDate')
        .lean();
    }

    const latest = records?.[0];
    if (!latest) return null;

    // Look up previous arrival rate for the exact same market + commodity to compute real delta
    const prevRecord = await MandiPrice.findOne({
      market: latest.market,
      commodity: latest.commodity,
      arrivalDate: { $lt: latest.arrivalDate },
    })
      .sort({ arrivalDate: -1 })
      .select('modalPrice')
      .lean();

    const priceChange =
      prevRecord && typeof prevRecord.modalPrice === 'number'
        ? Math.round(latest.modalPrice - prevRecord.modalPrice)
        : null;

    const cleanVariety =
      latest.variety && !['Normal', 'Other', 'FAQ'].includes(latest.variety)
        ? latest.variety
        : '';

    return {
      market: latest.market,
      state: latest.state,
      commodity: latest.commodity,
      variety: cleanVariety,
      modalPrice: Number(latest.modalPrice),
      priceChange,
      arrivalDate: latest.arrivalDate ? new Date(latest.arrivalDate).toISOString() : null,
    };
  } catch (error) {
    console.error('Failed to fetch featured mandi rate for landing page:', error);
    return null;
  }
}

// Server Component: queries MongoDB directly on the server and passes props to Client Component
export default async function LandingPage() {
  const featuredMandi = await getFeaturedMandiRate();

  return (
    <div className="w-full min-h-screen bg-[#F6F7F5] text-[#1F2A20] selection:bg-[#C4F246]/40 m-0 p-0 overflow-x-hidden">
      <LandingContent featuredMandi={featuredMandi} />
    </div>
  );
}
