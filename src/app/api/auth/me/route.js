import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session || !session.userId) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    await connectDB();
    const user = await User.findById(session.userId).lean();

    if (!user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    delete user.password;
    delete user.__v;
    user.role = user.role || 'farmer';

    return NextResponse.json(
      {
        authenticated: true,
        user,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Session Me API Error:', error);
    return NextResponse.json(
      { authenticated: false, error: 'Session check failed' },
      { status: 500 }
    );
  }
}

