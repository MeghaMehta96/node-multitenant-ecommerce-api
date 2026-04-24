require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Run with: node scripts/seed.js

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const Tenant = require('../src/models/Tenant');
  const User = require('../src/models/User');

  // Create tenant
  let tenant = await Tenant.findOne({ slug: 'store-a' });
  if (!tenant) {
    tenant = await Tenant.create({
      name: 'Store A',
      slug: 'store-a',
      settings: { currency: 'USD', timezone: 'UTC' }
    });
    console.log('Tenant created:', tenant.slug);
  } else {
    console.log('Tenant already exists:', tenant.slug);
  }

  // Create admin user
  const existing = await User.findOne({ email: 'admin@store-a.com', tenantId: tenant._id });
  if (!existing) {
    await User.create({
      tenantId: tenant._id,
      name: 'Admin',
      email: 'admin@store-a.com',
      password: 'Admin@1234',
      role: 'admin'
    });
    console.log('Admin user created: admin@store-a.com / Admin@1234');
  } else {
    console.log('Admin user already exists');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch((err) => { console.error(err); process.exit(1); });
