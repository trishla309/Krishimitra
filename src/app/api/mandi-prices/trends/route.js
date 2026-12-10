import { NextResponse } from 'next/server';
import { getHistoricalTrends } from '@/services/mandiService';
import { sanitizeStringParam } from '@/lib/utils';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const commodity = sanitizeStringParam(searchParams.get('commodity'), 'Wheat');
    const state = sanitizeStringParam(searchParams.get('state'), 'Punjab');
    const district = sanitizeStringParam(searchParams.get('district'), undefined);
    const market = sanitizeStringParam(searchParams.get('market'), undefined);
    const variety = sanitizeStringParam(searchParams.get('variety'), undefined);
    const range = sanitizeStringParam(searchParams.get('range'), 'all');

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


