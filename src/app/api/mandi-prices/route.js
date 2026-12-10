import { NextResponse } from 'next/server';
import { queryMandiPrices } from '@/services/mandiService';
import { sanitizeStringParam } from '@/lib/utils';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const commodity = sanitizeStringParam(searchParams.get('commodity'), '');
    const state = sanitizeStringParam(searchParams.get('state'), '');
    const district = sanitizeStringParam(searchParams.get('district'), '');
    const market = sanitizeStringParam(searchParams.get('market'), '');
    const date = sanitizeStringParam(searchParams.get('date'), '');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);

    const result = await queryMandiPrices({
      commodity,
      state,
      district,
      market,
      date,
      page,
      limit,
    });

    return NextResponse.json(
      {
        success: true,
        ...result,
        isCached: true,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    console.error('Mandi Prices API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve mandi prices. Please try again later.' },
      { status: 500 }
    );
  }
}

