import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getAdminCropDiagnosesData } from '@/services/adminService';

export async function GET(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const crop = searchParams.get('crop') || '';
    const category = searchParams.get('category') || '';
    const tier = searchParams.get('tier') || '';

    const data = await getAdminCropDiagnosesData({ page, limit, crop, category, tier });
    return NextResponse.json({ success: true, ...data }, { status: 200 });
  } catch (error) {
    console.error('Admin Diagnoses API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve AI crop diagnostics telemetry.' },
      { status: 500 }
    );
  }
}
