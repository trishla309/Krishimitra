import { SignJWT, jwtVerify } from 'jose';

const COOKIE_NAME = 'km_auth_token';

async function getCookieStore() {
  const { cookies } = await import('next/headers');
  return cookies();
}

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error(
      'JWT_SECRET environment variable is missing or invalid (minimum 32 characters required).'
    );
  }
  return new TextEncoder().encode(secret.trim());
}

/**
 * Normalizes email address (trimmed, lowercase)
 */
export function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

/**
 * Normalizes phone number (removes spaces, dashes, leading +91 or 0 for 10-digit standard)
 */
export function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2);
  }
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return digitsOnly.slice(1);
  }
  return digitsOnly;
}

/**
 * Generates signed JWT session token
 */
export async function signToken(payload) {
  const secret = getSecretKey();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
}

/**
 * Verifies JWT token and extracts payload
 */
export async function verifyToken(token) {
  if (!token) return null;
  try {
    const secret = getSecretKey();
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}

/**
 * Sets secure HTTP-only cookie in Next.js Server Action or Route Handler
 */
export async function setSessionCookie(token) {
  const cookieStore = await getCookieStore();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });
}

/**
 * Clears session cookie
 */
export async function clearSessionCookie() {
  const cookieStore = await getCookieStore();
  cookieStore.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

/**
 * Retrieves and verifies current user session from cookies or request
 */
export async function getCurrentSession(request = null) {
  try {
    let token = null;

    if (request && typeof request.cookies?.get === 'function') {
      token = request.cookies.get(COOKIE_NAME)?.value;
    }

    if (!token && request && typeof request.headers?.get === 'function') {
      const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      }
    }

    if (!token) {
      const cookieStore = await getCookieStore();
      token = cookieStore.get(COOKIE_NAME)?.value;
    }

    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

/**
 * Server-side authorization check for admin routes.
 * Returns { authorized: true, session } or { authorized: false, error, status }.
 */
export async function requireAdminSession(request = null) {
  const session = await getCurrentSession(request);

  if (!session || !session.userId) {
    return {
      authorized: false,
      status: 401,
      error: 'Authentication required. Please log in to access this resource.',
      session: null,
    };
  }

  if (session.role !== 'admin') {
    return {
      authorized: false,
      status: 403,
      error: 'Access denied. Administrator privileges are required to access this resource.',
      session,
    };
  }

  return {
    authorized: true,
    status: 200,
    session,
  };
}

/**
 * Blocks destructive/write mutations for Demo Farmer accounts with a polite 403.
 */
export function checkDemoMutationGuard(session) {
  if (session?.isDemo) {
    return {
      blocked: true,
      status: 403,
      error:
        'Demo Farmer mode is read-only. Please sign up for a free account to save or modify your data.',
    };
  }
  return { blocked: false };
}
