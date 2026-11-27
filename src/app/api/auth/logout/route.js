import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json(
      { success: true, message: 'Logged out successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Logout API Error:', error);
    return NextResponse.json(
      { error: 'Failed to complete logout.' },
      { status: 500 }
    );
  }
}

