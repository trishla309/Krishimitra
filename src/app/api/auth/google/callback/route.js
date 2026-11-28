import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { signToken } from '@/lib/auth';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  // If user canceled Google sign in or an error was returned by Google
  if (error || !code) {
    console.warn('Google OAuth returned error or missing code:', error);
    return NextResponse.redirect(`${origin}/login?error=google_auth_cancelled`);
  }

  // Validate state against cookie to prevent CSRF
  const storedState = request.cookies.get('km_oauth_state')?.value;
  if (!state || !storedState || state !== storedState) {
    console.error('Google OAuth state mismatch (CSRF check failed).');
    return NextResponse.redirect(`${origin}/login?error=state_mismatch`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${origin}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    console.error('Missing Google OAuth environment variables.');
    return NextResponse.redirect(`${origin}/login?error=server_configuration_error`);
  }

  try {
    // 1. Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Failed to exchange code for Google token:', errorText);
      return NextResponse.redirect(`${origin}/login?error=token_exchange_failed`);
    }

    const tokenData = await tokenResponse.json();
    const { access_token } = tokenData;

    // 2. Fetch user's profile from Google
    const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    if (!userinfoResponse.ok) {
      console.error('Failed to fetch user profile from Google');
      return NextResponse.redirect(`${origin}/login?error=profile_fetch_failed`);
    }

    const googleProfile = await userinfoResponse.json();
    const { id: googleId, email, name, picture } = googleProfile;

    if (!email) {
      return NextResponse.redirect(`${origin}/login?error=email_not_provided`);
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 3. Connect to MongoDB and find or create User
    await connectDB();

    let user = await User.findOne({
      $or: [{ googleId }, { email: normalizedEmail }],
    });

    if (user) {
      // If user was previously registered by email, link their googleId and avatar
      let isUpdated = false;
      if (!user.googleId) {
        user.googleId = googleId;
        isUpdated = true;
      }
      if (picture && !user.avatar) {
        user.avatar = picture;
        isUpdated = true;
      }
      if (isUpdated) {
        await user.save();
      }
    } else {
      const cookieLocale = request.cookies.get('km_locale')?.value;
      const preferredLanguage = ['en', 'hi', 'pa'].includes(cookieLocale) ? cookieLocale : 'hi';
      // Create new user authenticated via Google
      user = await User.create({
        fullName: name || 'Farmer',
        email: normalizedEmail,
        googleId,
        avatar: picture || '',
        authProvider: 'google',
        role: 'farmer',
        preferredLanguage,
      });
    }

    // 4. Generate KrishiMitra JWT Session Token
    const sessionToken = await signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role || 'farmer',
      fullName: user.fullName,
    });

    // 5. Create redirect response and set HTTP-only cookie
    const response = NextResponse.redirect(`${origin}/dashboard`);

    response.cookies.set('km_auth_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    // Clear the one-time oauth state cookie
    response.cookies.set('km_oauth_state', '', {
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch (err) {
    console.error('Google OAuth Callback exception:', err);
    return NextResponse.redirect(`${origin}/login?error=internal_server_error`);
  }
}
