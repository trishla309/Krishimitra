import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getAdminMandiRecords } from '@/services/adminService';

export async function GET(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const commodity = searchParams.get('commodity') || '';
    const state = searchParams.get('state') || '';
    const district = searchParams.get('district') || '';
    const market = searchParams.get('market') || '';
    const date = searchParams.get('date') || '';
    const sortBy = searchParams.get('sortBy') || 'arrivalDate';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '25', 10);

    const result = await getAdminMandiRecords({
      commodity,
      state,
      district,
      market,
      date,
      sortBy,
      sortOrder,
      page,
      limit,
    });

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (error) {
    console.error('Admin Mandi Records API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve mandi records for administration.' },
      { status: 500 }
    );
  }
}

