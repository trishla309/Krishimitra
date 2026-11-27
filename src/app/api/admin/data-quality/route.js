import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getMandiDataQualityAudit } from '@/services/adminService';

export async function GET(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const audit = await getMandiDataQualityAudit();
    return NextResponse.json({ success: true, audit }, { status: 200 });
  } catch (error) {
    console.error('Admin Data Quality API Error:', error);
    return NextResponse.json(
      { error: 'Failed to perform mandi data quality audit.' },
      { status: 500 }
    );
  }
}

