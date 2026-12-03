import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { syncAgmarknetData } from '@/services/mandiService';
import MandiPrice from '@/models/MandiPrice';
import connectDB from '@/lib/db';

export async function POST(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const result = await syncAgmarknetData();
    return NextResponse.json({
      success: true,
      message: 'Mandi price dataset synchronized successfully.',
      ...result,
    });
  } catch (error) {
    console.error('Mandi Price Sync Error:', error);
    return NextResponse.json(
      { error: 'Failed to synchronize mandi data. Please try again later.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();
    const count = await MandiPrice.countDocuments();
    const latest = await MandiPrice.findOne().sort({ arrivalDate: -1 }).lean();

    return NextResponse.json({
      configured: Boolean(process.env.DATA_GOV_API_KEY || process.env.DATAGOV_API_KEY),
      totalRecordsInDb: count,
      latestArrivalDate: latest?.arrivalDate || null,
      lastSyncTimestamp: latest?.retrievedAt || null,
      dataSource: latest?.dataSource || 'AGMARKNET / data.gov.in',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Unable to check sync status.' },
      { status: 500 }
    );
  }
}

