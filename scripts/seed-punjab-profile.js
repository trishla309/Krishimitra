import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import FarmProfile from '../src/models/FarmProfile.js';

dotenv.config({ path: '.env.local' });

async function seedPunjabProfile() {
  console.log('Connecting to database to setup Punjab profile...');
  await connectDB();

  // 1. Find the currently active user Trishtha
  let user = await User.findOne({ email: 'trishtha97@gmail.com' });
  if (!user) {
    user = await User.findOne({ role: 'farmer' });
  }

  if (!user) {
    console.log('Creating a default Punjab farmer account...');
    user = await User.create({
      fullName: 'Harpreet Singh (Punjab Kisan)',
      email: 'harpreet.punjab@krishimitra.org',
      phone: '9876501234',
      password: 'PunjabKisan@2026',
      preferredLanguage: 'pa',
      role: 'farmer',
    });
  }

  console.log(`Setting up complete Punjab farm profile for user: ${user.fullName} (${user.email})...`);

  // 2. Upsert a complete FarmProfile tailored specifically to Punjab
  const punjabProfileData = {
    user: user._id,
    state: 'Punjab',
    district: 'Ludhiana',
    village: 'Samrala',
    farmArea: 8.5,
    farmAreaUnit: 'acre',
    soilType: 'Alluvial',
    irrigationSource: 'Borewell / Tube well',
    farmingSeason: 'Rabi (Winter)',
    currentCrops: ['Wheat', 'Paddy', 'Mustard', 'Potato'],
  };

  const existingProfile = await FarmProfile.findOne({ user: user._id });
  let savedProfile;

  if (existingProfile) {
    Object.assign(existingProfile, punjabProfileData);
    savedProfile = await existingProfile.save();
    console.log('✓ Existing farm profile updated to Punjab successfully.');
  } else {
    savedProfile = await FarmProfile.create(punjabProfileData);
    console.log('✓ New complete Punjab farm profile created successfully.');
  }

  console.log('\n--- PUNJAB FARM PROFILE SUMMARY ---');
  console.log(`Farmer Name   : ${user.fullName}`);
  console.log(`Account Email : ${user.email}`);
  console.log(`Location      : Village ${savedProfile.village}, District ${savedProfile.district}, ${savedProfile.state}`);
  console.log(`Total Area    : ${savedProfile.farmArea} ${savedProfile.farmAreaUnit}s`);
  console.log(`Soil Type     : ${savedProfile.soilType} (Prime Indo-Gangetic Plains)`);
  console.log(`Irrigation    : ${savedProfile.irrigationSource}`);
  console.log(`Current Season: ${savedProfile.farmingSeason}`);
  console.log(`Active Crops  : ${savedProfile.currentCrops.join(', ')}`);
  console.log('-------------------------------------\n');

  process.exit(0);
}

seedPunjabProfile().catch((err) => {
  console.error('Failed to seed Punjab profile:', err);
  process.exit(1);
});

