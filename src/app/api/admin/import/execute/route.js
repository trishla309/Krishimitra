import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { executeAdminImport } from '@/services/adminService';

export async function POST(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const records = body?.records;
    const sourceName = body?.sourceName || 'Admin Batch Ingestion';

    if (!records || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: 'Invalid payload: "records" must be a non-empty array.' },
        { status: 400 }
      );
    }

    const result = await executeAdminImport(records, sourceName);
    return NextResponse.json({ success: true, result }, { status: 200 });
  } catch (error) {
    console.error('Admin Import Execution API Error:', error);
    return NextResponse.json(
      { error: 'Failed to execute mandi data import.' },
      { status: 500 }
    );
  }
}

