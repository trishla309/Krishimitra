import { NextResponse } from 'next/server';
import { getCurrentSession, checkDemoMutationGuard } from '@/lib/auth';
import { sanitizeStringParam } from '@/lib/utils';
import connectDB from '@/lib/db';
import FarmProfile from '@/models/FarmProfile';
import { invalidateCache } from '@/lib/cache';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to access farm profiles.' },
        { status: 401 }
      );
    }

    await connectDB();
    const profile = await FarmProfile.findOne({ user: session.userId }).lean();

    return NextResponse.json({ profile: profile || null }, { status: 200 });
  } catch (error) {
    console.error('Get Farm Profile Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve farm profile.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to save your farm profile.' },
        { status: 401 }
      );
    }

    const demoGuard = checkDemoMutationGuard(session);
    if (demoGuard.blocked) {
      return NextResponse.json(
        { error: demoGuard.error, isDemoBlocked: true },
        { status: demoGuard.status }
      );
    }

    const body = await request.json();
    const state = sanitizeStringParam(body?.state, '');
    const district = sanitizeStringParam(body?.district, '');
    const village = sanitizeStringParam(body?.village, '');
    const farmArea = body?.farmArea;
    const farmAreaUnit = sanitizeStringParam(body?.farmAreaUnit, 'acre');
    const soilType = sanitizeStringParam(body?.soilType, 'Alluvial');
    const irrigationSource = sanitizeStringParam(body?.irrigationSource, 'Borewell / Tube well');
    const farmingSeason = sanitizeStringParam(body?.farmingSeason, 'Kharif (Monsoon)');
    const currentCrops = body?.currentCrops;

    // Server-side validations
    if (!state) {
      return NextResponse.json(
        { error: 'State is required.' },
        { status: 400 }
      );
    }

    if (!district) {
      return NextResponse.json(
        { error: 'District is required.' },
        { status: 400 }
      );
    }

    const numericArea = parseFloat(farmArea);
    if (isNaN(numericArea) || numericArea <= 0 || numericArea > 10000) {
      return NextResponse.json(
        { error: 'Please enter a valid farm area between 0.1 and 10,000.' },
        { status: 400 }
      );
    }

    const validUnits = ['acre', 'hectare'];
    const cleanUnit = validUnits.includes(farmAreaUnit) ? farmAreaUnit : 'acre';

    const validSoils = [
      'Alluvial',
      'Black (Regur)',
      'Red & Yellow',
      'Laterite',
      'Sandy / Desert',
      'Clayey',
      'Loamy',
      'Other',
    ];
    const cleanSoil = validSoils.includes(soilType) ? soilType : 'Alluvial';

    const validIrrigation = [
      'Canal',
      'Borewell / Tube well',
      'Rainfed',
      'Drip / Sprinkler',
      'River / Pond',
      'Other',
    ];
    const cleanIrrigation = validIrrigation.includes(irrigationSource)
      ? irrigationSource
      : 'Borewell / Tube well';

    const validSeasons = [
      'Kharif (Monsoon)',
      'Rabi (Winter)',
      'Zaid (Summer)',
      'Year-round',
    ];
    const cleanSeason = validSeasons.includes(farmingSeason)
      ? farmingSeason
      : 'Kharif (Monsoon)';

    let cropsArray = [];
    if (Array.isArray(currentCrops)) {
      cropsArray = currentCrops
        .map((c) => (typeof c === 'string' ? c.trim() : ''))
        .filter(Boolean);
    } else if (typeof currentCrops === 'string') {
      cropsArray = currentCrops
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
    }

    await connectDB();

    const profileData = {
      user: session.userId,
      state: state.trim(),
      district: district.trim(),
      village: village ? village.trim() : '',
      farmArea: numericArea,
      farmAreaUnit: cleanUnit,
      soilType: cleanSoil,
      irrigationSource: cleanIrrigation,
      farmingSeason: cleanSeason,
      currentCrops: cropsArray,
    };

    // Upsert to ensure exactly one profile per authenticated user
    const updatedProfile = await FarmProfile.findOneAndUpdate(
      { user: session.userId },
      { $set: profileData },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await invalidateCache('', ['crop-suggestions', 'nearby-mandis']);

    return NextResponse.json(
      {
        success: true,
        message: 'Farm profile saved successfully.',
        profile: updatedProfile,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Save Farm Profile Error:', error);
    return NextResponse.json(
      { error: 'Failed to save farm profile. Please verify your inputs.' },
      { status: 500 }
    );
  }
}

