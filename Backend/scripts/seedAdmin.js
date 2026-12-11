// Idempotent CLI script to seed or update the initial admin account from environment variables.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User');
const { connectDB, disconnectDB } = require('../config/db');
const { hashPassword } = require('../utils/password');

const seedAdmin = async () => {
  const name = (process.env.ADMIN_NAME || 'System Admin').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || password.length < 6) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD (min 6 characters) are required');
  }

  await connectDB();

  const passwordHash = await hashPassword(password);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    await existing.save();
    console.log(`Updated existing admin user: ${email}`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
    });
    console.log(`Created admin user: ${email}`);
  }
};

if (require.main === module) {
  seedAdmin()
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Admin seed failed:', error.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedAdmin };
