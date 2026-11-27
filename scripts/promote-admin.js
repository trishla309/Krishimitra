import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import { normalizeEmail, normalizePhone } from '../src/lib/auth.js';

dotenv.config({ path: '.env.local' });

// Ensure DNS resolvers on Windows for MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

async function promoteAdmin() {
  const args = process.argv.slice(2);
  const identifierArg = args.find((a) => !a.startsWith('--'));
  const isDemote = args.includes('--demote');
  const targetRole = isDemote ? 'farmer' : 'admin';

  const rawIdentifier = identifierArg || process.env.ADMIN_IDENTIFIER || process.env.ADMIN_EMAIL;

  if (!rawIdentifier) {
    console.error(`\n❌ Error: No user identifier provided.`);
    console.log(`\nUsage:`);
    console.log(`  node scripts/promote-admin.js <email-or-phone> [--demote]`);
    console.log(`  npm run admin:promote -- user@example.com\n`);
    process.exit(1);
  }

  try {
    await connectDB();
    console.log(`Connected to MongoDB Atlas.`);

    let query = {};
    if (rawIdentifier.includes('@')) {
      query.email = normalizeEmail(rawIdentifier);
    } else {
      query.phone = normalizePhone(rawIdentifier);
    }

    const user = await User.findOne(query);

    if (!user) {
      console.error(`\n❌ User not found matching: "${rawIdentifier}"`);
      const allUsers = await User.find({}).select('fullName email phone role').lean();
      console.log(`\nExisting registered accounts (${allUsers.length}):`);
      allUsers.forEach((u) => {
        console.log(`  - ${u.fullName} | Email: ${u.email} | Phone: ${u.phone} | Role: ${u.role || 'farmer'}`);
      });
      process.exit(1);
    }

    user.role = targetRole;
    await user.save();

    console.log(`\n✅ Account successfully updated!`);
    console.log(`   Name:   ${user.fullName}`);
    console.log(`   Email:  ${user.email}`);
    console.log(`   Phone:  ${user.phone}`);
    console.log(`   Role:   ${user.role.toUpperCase()}`);
    console.log(`\nThis user now has ${targetRole === 'admin' ? 'full administrative privileges (/admin)' : 'farmer access'}.\n`);
    process.exit(0);
  } catch (error) {
    console.error(`\n❌ Error updating user role:`, error.message);
    process.exit(1);
  }
}

promoteAdmin();

