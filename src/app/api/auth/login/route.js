import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import {
  normalizeEmail,
  normalizePhone,
  signToken,
  setSessionCookie,
} from '@/lib/auth';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

export async function POST(request) {
  try {
    const rate = await checkRateLimit({
      request,
      keyPrefix: 'auth-login',
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    await connectDB();

    const body = await request.json();
    const { identifier, password } = body;

    if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
      return NextResponse.json(
        { error: 'Email address or mobile phone number is required.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'Password is required.' },
        { status: 400 }
      );
    }

    const trimmedIdentifier = identifier.trim();
    let query = {};

    if (trimmedIdentifier.includes('@')) {
      query.email = normalizeEmail(trimmedIdentifier);
    } else {
      query.phone = normalizePhone(trimmedIdentifier);
    }

    // Explicitly select password field to compare
    const user = await User.findOne(query).select('+password');

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials. Please verify your login details and password.' },
        { status: 401 }
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid credentials. Please verify your login details and password.' },
        { status: 401 }
      );
    }

    const safeUser = user.toSafeObject();
    const token = await signToken({
      userId: safeUser._id.toString(),
      email: safeUser.email,
      phone: safeUser.phone,
      fullName: safeUser.fullName,
      preferredLanguage: safeUser.preferredLanguage,
      role: safeUser.role || 'farmer',
    });

    await setSessionCookie(token);

    const response = NextResponse.json(
      {
        success: true,
        message: 'Signed in successfully.',
        user: safeUser,
      },
      { status: 200 }
    );

    if (safeUser.preferredLanguage) {
      response.cookies.set('km_locale', safeUser.preferredLanguage, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      });
    }

    return response;
  } catch (error) {
    console.error('Login API Error:', error);
    return NextResponse.json(
      { error: 'Authentication service temporarily unavailable. Please try again.' },
      { status: 500 }
    );
  }
}

