import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getAdminSystemStats } from '@/services/adminService';

export async function GET(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const stats = await getAdminSystemStats();
    return NextResponse.json({ success: true, stats }, { status: 200 });
  } catch (error) {
    console.error('Admin Stats API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve administrative statistics.' },
      { status: 500 }
    );
  }
}

