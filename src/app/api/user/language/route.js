import { NextResponse } from 'next/server';
import { getCurrentSession, checkDemoMutationGuard } from '@/lib/auth';
import { sanitizeStringParam } from '@/lib/utils';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';

const VALID_LANGUAGES = ['en', 'hi', 'pa'];

export async function POST(request) {
  try {
    const body = await request.json();
    const language = sanitizeStringParam(body?.language, '');

    if (!language || !VALID_LANGUAGES.includes(language)) {
      return NextResponse.json(
        { error: 'Invalid language selection. Must be one of: en, hi, pa.' },
        { status: 400 }
      );
    }

    // Check if user is authenticated
    const session = await getCurrentSession();

    if (session && session.userId && !checkDemoMutationGuard(session).blocked) {
      await connectDB();
      await Promise.all([
        User.findByIdAndUpdate(session.userId, { preferredLanguage: language }),
        FarmProfile.findOneAndUpdate(
          { user: session.userId },
          { preferredLanguage: language }
        ),
      ]);
    }

    const response = NextResponse.json(
      { success: true, language, persisted: Boolean(session?.userId) },
      { status: 200 }
    );

    // Set cookie on response
    response.cookies.set('km_locale', language, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('Language Update API Error:', error);
    return NextResponse.json(
      { error: 'Failed to update language preference.' },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const session = await getCurrentSession();
    if (session && session.userId) {
      await connectDB();
      const user = await User.findById(session.userId).select('preferredLanguage').lean();
      if (user?.preferredLanguage) {
        return NextResponse.json({ language: user.preferredLanguage });
      }
    }

    const cookieLang = request.cookies.get('km_locale')?.value;
    if (cookieLang && VALID_LANGUAGES.includes(cookieLang)) {
      return NextResponse.json({ language: cookieLang });
    }

    return NextResponse.json({ language: 'en' });
  } catch (error) {
    return NextResponse.json({ language: 'en' });
  }
}

