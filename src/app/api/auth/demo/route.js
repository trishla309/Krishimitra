import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import FarmProfile from '@/models/FarmProfile';
import { signToken, setSessionCookie } from '@/lib/auth';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

const DEMO_EMAIL = 'demo.farmer@krishimitra.in';

export async function POST(request) {
  try {
    const rate = await checkRateLimit({
      request,
      keyPrefix: 'auth-demo',
      limit: 20,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }

    await connectDB();

    let user = await User.findOne({ email: DEMO_EMAIL });

    if (!user) {
      user = await User.create({
        fullName: 'Rajesh Kumar',
        email: DEMO_EMAIL,
        authProvider: 'demo',
        isDemo: true,
        role: 'farmer',
        preferredLanguage: 'en',
      });
    } else if (!user.isDemo || user.authProvider !== 'demo') {
      user.isDemo = true;
      user.authProvider = 'demo';
      await user.save();
    }

    await FarmProfile.findOneAndUpdate(
      { user: user._id },
      {
        $setOnInsert: {
          user: user._id,
          state: 'Punjab',
          district: 'Ludhiana',
          village: 'Khanna',
          farmArea: 5,
          farmAreaUnit: 'acre',
          soilType: 'Alluvial',
          irrigationSource: 'Borewell / Tube well',
          farmingSeason: 'Rabi (Winter)',
          currentCrops: ['Wheat', 'Paddy'],
        },
      },
      { upsert: true, new: true }
    );

    const token = await signToken({
      userId: user._id.toString(),
      role: user.role || 'farmer',
      isDemo: true,
    });
    await setSessionCookie(token);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Demo auth error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to start Demo Farmer session.' },
      { status: 500 }
    );
  }
}
