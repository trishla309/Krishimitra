const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let val = (match[2] || '').trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
    env[match[1]] = val;
  }
});

const punjabData = {
  state: 'Punjab',
  district: 'Ludhiana',
  village: 'Samrala',
  farmArea: 10,
  farmAreaUnit: 'acre',
  soilType: 'Alluvial',
  irrigationSource: 'Borewell / Tube well',
  farmingSeason: 'Rabi (Winter)',
  currentCrops: ['Wheat', 'Paddy', 'Mustard', 'Potato'],
};

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  const User = mongoose.model('User', new mongoose.Schema({
    fullName: String,
    email: String,
    phone: String,
    role: String
  }));

  const FarmProfileSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    state: String,
    district: String,
    village: String,
    farmArea: Number,
    farmAreaUnit: String,
    soilType: String,
    irrigationSource: String,
    farmingSeason: String,
    currentCrops: [String],
  }, { timestamps: true });

  const FarmProfile = mongoose.model('FarmProfile', FarmProfileSchema);

  const users = await User.find({});
  console.log(`Found ${users.length} users in database:`);

  for (const u of users) {
    console.log(`Updating FarmProfile for user: ${u.fullName || u.email} (${u.email}) [ID: ${u._id}]`);
    await FarmProfile.findOneAndUpdate(
      { user: u._id },
      { ...punjabData, user: u._id },
      { upsert: true, new: true, runValidators: true }
    );
    console.log(`✓ Punjab FarmProfile saved for ${u.email}`);
  }

  console.log('\nAll users successfully updated with Punjab farm details!');
  process.exit(0);
}

main().catch(err => {
  console.error('Error seeding Punjab profile:', err);
  process.exit(1);
});
