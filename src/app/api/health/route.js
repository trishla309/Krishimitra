import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';

export async function GET() {
  try {
    const conn = await connectDB();
    return NextResponse.json({
      status: 'ok',
      service: 'KrishiMitra API',
      phase: 1,
      database: {
        connected: true,
        host: conn.connection.host,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'KrishiMitra API',
        phase: 1,
        database: {
          connected: false,
          error: error.message,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
