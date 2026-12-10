import { NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { normalizeEmail, normalizePhone, signToken, setSessionCookie } from '@/lib/auth';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'krishimitra-4be62';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

export async function POST(request) {
  try {
    const rate = await checkRateLimit({
      request,
      keyPrefix: 'auth-firebase',
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    const body = await request.json();
    const { idToken, fullName, preferredLanguage } = body || {};

    if (!idToken || typeof idToken !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Firebase ID token is required.' },
        { status: 400 }
      );
    }

    let payload;
    try {
      const verified = await jwtVerify(idToken, FIREBASE_JWKS, {
        issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
        audience: FIREBASE_PROJECT_ID,
      });
      payload = verified.payload;
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired Firebase authentication token.' },
        { status: 401 }
      );
    }

    const firebaseUid = payload.sub;
    const rawEmail = payload.email || '';
    const rawPhone = payload.phone_number || '';
    const signInProvider = payload.firebase?.sign_in_provider;

    const email = rawEmail ? normalizeEmail(rawEmail) : '';
    const phone = rawPhone ? normalizePhone(rawPhone) : '';

    await connectDB();

    const orClauses = [{ firebaseUid }];
    if (email) orClauses.push({ email });
    if (phone) orClauses.push({ phone });

    let user = await User.findOne({ $or: orClauses });

    const resolvedName =
      (typeof fullName === 'string' && fullName.trim().length >= 2
        ? fullName.trim()
        : null) ||
      (typeof payload.name === 'string' && payload.name.trim().length >= 2
        ? payload.name.trim()
        : null) ||
      'Farmer';

    if (!user) {
      user = await User.create({
        fullName: resolvedName,
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
        firebaseUid,
        avatar: typeof payload.picture === 'string' ? payload.picture : '',
        authProvider: signInProvider === 'google.com' ? 'google' : 'phone',
        preferredLanguage: ['en', 'hi', 'pa'].includes(preferredLanguage)
          ? preferredLanguage
          : 'hi',
      });
    } else {
      let dirty = false;
      if (!user.firebaseUid) {
        user.firebaseUid = firebaseUid;
        dirty = true;
      }
      if (
        typeof fullName === 'string' &&
        fullName.trim().length >= 2 &&
        user.fullName === 'Farmer'
      ) {
        user.fullName = fullName.trim();
        dirty = true;
      }
      if (email && !user.email) {
        user.email = email;
        dirty = true;
      }
      if (phone && !user.phone) {
        user.phone = phone;
        dirty = true;
      }
      if (typeof payload.picture === 'string' && payload.picture && !user.avatar) {
        user.avatar = payload.picture;
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    }

    const token = await signToken({
      userId: user._id.toString(),
      role: user.role || 'farmer',
      isDemo: Boolean(user.isDemo),
    });
    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Firebase session sync error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to complete authentication session.' },
      { status: 500 }
    );
  }
}
