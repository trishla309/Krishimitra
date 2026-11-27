import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import { signToken } from '../src/lib/auth.js';
import { POST } from '../src/app/api/crop-doctor/analyze/route.js';

dotenv.config({ path: '.env.local' });

async function testCropDoctor() {
  console.log('Testing AI Crop Doctor API route...');
  await connectDB();

  const user = await User.findOne({ email: 'trishtha97@gmail.com' });
  const token = await signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  // Create mock request with sample wheat rust
  const req = {
    cookies: {
      get: (name) => (name === 'km_auth_token' ? { value: token } : null),
    },
    headers: new Headers({
      'Content-Type': 'application/json',
    }),
    json: async () => ({
      crop: 'Wheat',
      plantPart: 'Leaf',
      region: 'Punjab',
      sampleId: 'sample-wheat-rust',
    }),
  };

  const response = await POST(req);
  const data = await response.json();

  console.log('API Status:', response.status);
  console.log('AI Engine Source:', data.source);
  console.log('Diagnosed Disease:', data.data?.diseaseName);
  console.log('Confidence Score:', data.data?.confidenceScore + '%');
  console.log('First Action:', data.data?.immediateChemicalAction?.[0]);

  if (response.status === 200 && data.success && data.data?.diseaseName) {
    console.log('\n✓ PASS: Crop Doctor API returned verified diagnosis and remedies successfully!');
    process.exit(0);
  } else {
    console.error('❌ FAIL: Crop Doctor did not return expected data.');
    process.exit(1);
  }
}

testCropDoctor().catch((err) => {
  console.error(err);
  process.exit(1);
});

