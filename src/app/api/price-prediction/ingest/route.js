import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { ingestHistoricalMandiRecords } from '@/services/predictionService';

export async function POST(request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const records = Array.isArray(body) ? body : body.records;
    const sourceName = body.source || 'Official Agmarknet Historical Archive';

    if (!records || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: 'Invalid payload: records array is required.' },
        { status: 400 }
      );
    }

    const result = await ingestHistoricalMandiRecords(records, sourceName);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error during historical mandi ingestion:', error);
    return NextResponse.json(
      { error: 'Failed to ingest historical mandi records.' },
      { status: 500 }
    );
  }
}

