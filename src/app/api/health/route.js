import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json({
      status: 'ok',
      service: 'KrishiMitra API',
      phase: 1,
      database: {
        connected: true,
      },
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'KrishiMitra API',
        phase: 1,
        database: {
          connected: false,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
