import { NextResponse } from 'next/server';
import { evaluatePredictionReadiness } from '@/services/predictionService';

export async function GET() {
  try {
    const data = await evaluatePredictionReadiness();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error checking prediction readiness:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate prediction readiness status.' },
      { status: 500 }
    );
  }
}

