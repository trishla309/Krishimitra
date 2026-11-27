import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getNearbyMandisAndInsights } from '@/services/nearbyMandiService';

export async function GET(request) {
  try {
    const session = await getCurrentSession();
    const { searchParams } = new URL(request.url);

    const commodity = searchParams.get('commodity') || undefined;
    const state = searchParams.get('state') || undefined;
    const district = searchParams.get('district') || undefined;
    const sortBy = searchParams.get('sortBy') || 'relevance';

    const data = await getNearbyMandisAndInsights({
      userId: session?.userId || null,
      commodity,
      state,
      district,
      sortBy,
    });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error fetching nearby mandis & selling insights:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve nearby mandi recommendations and selling insights.' },
      { status: 500 }
    );
  }
}

