import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { syncAgmarknetData } from '@/services/mandiService';

export async function POST(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const syncResult = await syncAgmarknetData();
    return NextResponse.json({ success: true, result: syncResult }, { status: 200 });
  } catch (error) {
    console.error('Admin Agmarknet Sync API Error:', error);
    return NextResponse.json(
      { error: 'Failed to trigger official Agmarknet data synchronization.' },
      { status: 500 }
    );
  }
}

