import { NextResponse } from 'next/server';
import { getHistoricalTrends } from '@/services/mandiService';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const commodity = searchParams.get('commodity') || 'Wheat';
    const state = searchParams.get('state') || 'Punjab';
    const district = searchParams.get('district') || undefined;
    const market = searchParams.get('market') || undefined;
    const variety = searchParams.get('variety') || undefined;
    const range = searchParams.get('range') || 'all';

    const data = await getHistoricalTrends({
      commodity,
      state,
      district,
      market,
      variety,
      range,
    });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=900',
      },
    });
  } catch (error) {
    console.error('Error fetching mandi price trends:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve historical price trends.' },
      { status: 500 }
    );
  }
}


