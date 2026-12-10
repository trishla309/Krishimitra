import { NextResponse } from 'next/server';
import { getPredictionForCropMarket } from '@/services/predictionService';
import { sanitizeStringParam } from '@/lib/utils';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const commodity = sanitizeStringParam(searchParams.get('commodity'), '');
    const market = sanitizeStringParam(searchParams.get('market'), undefined);

    if (!commodity) {
      return NextResponse.json(
        { error: 'Commodity parameter is required for price prediction.' },
        { status: 400 }
      );
    }

    const result = await getPredictionForCropMarket({ commodity, market });
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error generating price prediction:', error);
    return NextResponse.json(
      { error: 'Failed to process price prediction request.' },
      { status: 500 }
    );
  }
}

