import { NextResponse } from 'next/server';
import { compareMandis } from '@/services/mandiService';
import { sanitizeStringParam } from '@/lib/utils';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const commodity = sanitizeStringParam(searchParams.get('commodity'), '');
    const marketsParam = sanitizeStringParam(searchParams.get('markets'), '');
    const date = sanitizeStringParam(searchParams.get('date'), undefined);

    if (!commodity) {
      return NextResponse.json(
        { error: 'Commodity parameter is required.' },
        { status: 400 }
      );
    }

    const markets = marketsParam
      ? marketsParam.split(',').map((m) => m.trim()).filter(Boolean)
      : [];

    const data = await compareMandis({
      commodity,
      markets,
      date,
    });

    if (data.error && data.error.includes('Please select between')) {
      return NextResponse.json(data, { status: 400 });
    }

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error comparing mandis:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve mandi comparison data.' },
      { status: 500 }
    );
  }
}

