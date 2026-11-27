import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { previewAndValidateImport } from '@/services/adminService';

export async function POST(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const records = body?.records;

    if (!records || !Array.isArray(records)) {
      return NextResponse.json(
        { error: 'Invalid payload: "records" must be an array of mandi price objects.' },
        { status: 400 }
      );
    }

    const preview = await previewAndValidateImport(records);
    return NextResponse.json({ success: true, preview }, { status: 200 });
  } catch (error) {
    console.error('Admin Import Preview API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate import validation preview.' },
      { status: 500 }
    );
  }
}

