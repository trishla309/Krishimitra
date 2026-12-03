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
      keyPrefix: 'auth-register',
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    await connectDB();

    const body = await request.json();
    const { fullName, email, phone, password, preferredLanguage } = body;

    // 1. Server-side validations
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      return NextResponse.json(
        { error: 'Full name is required and must be at least 2 characters.' },
        { status: 400 }
      );
    }

    const cleanEmail = email && typeof email === 'string' && email.trim()
      ? normalizeEmail(email)
      : undefined;
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length !== 10) {
      return NextResponse.json(
        { error: 'A valid 10-digit mobile phone number is required.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const validLang = ['en', 'hi', 'pa'].includes(preferredLanguage)
      ? preferredLanguage
      : 'hi';

    // 2. Duplicate check for email (only when email is provided)
    if (cleanEmail) {
      const existingEmail = await User.findOne({ email: cleanEmail }).lean();
      if (existingEmail) {
        return NextResponse.json(
          { error: 'An account with this email address already exists. Please log in instead.' },
          { status: 409 }
        );
      }
    }

    // 3. Duplicate check for phone
    const existingPhone = await User.findOne({ phone: cleanPhone }).lean();
    if (existingPhone) {
      return NextResponse.json(
        { error: 'An account with this mobile number already exists. Please log in instead.' },
        { status: 409 }
      );
    }

    // 4. Create and save new user (role is strictly forced to farmer; cannot self-promote)
    const newUser = new User({
      fullName: fullName.trim(),
      ...(cleanEmail ? { email: cleanEmail } : {}),
      phone: cleanPhone,
      password,
      preferredLanguage: validLang,
      role: 'farmer',
    });

    await newUser.save();

    // 5. Generate secure session token and set HTTP-only cookie
    const safeUser = newUser.toSafeObject();
    const token = await signToken({
      userId: safeUser._id.toString(),
      email: safeUser.email,
      phone: safeUser.phone,
      fullName: safeUser.fullName,
      preferredLanguage: safeUser.preferredLanguage,
      role: 'farmer',
    });

    await setSessionCookie(token);

    const response = NextResponse.json(
      {
        success: true,
        message: 'Account registered successfully.',
        user: safeUser,
      },
      { status: 201 }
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
    // Handle MongoDB duplicate key error (code 11000)
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'account';
      return NextResponse.json(
        {
          error: `An account with this ${field === 'email' ? 'email address' : 'mobile number'} is already registered.`,
        },
        { status: 409 }
      );
    }

    console.error('Registration API Error:', error);
    return NextResponse.json(
      { error: 'Failed to complete registration. Please try again later.' },
      { status: 500 }
    );
  }
}

