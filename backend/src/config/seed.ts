import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { Sale } from '../models/Sale';

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

async function importUsersFromDefaultDb(): Promise<void> {
  const currentCount = await User.countDocuments();
  if (currentCount > 0 || mongoose.connection.name === 'test') {
    return;
  }

  const testDb = mongoose.connection.useDb('test', { useCache: true });
  const TestUser = testDb.model('User', User.schema, 'users');
  const docs = await TestUser.find().lean();
  if (!docs.length) {
    return;
  }

  await User.insertMany(docs);
  console.log(`Imported ${docs.length} user(s) from test.users into ${mongoose.connection.name}.users`);
}

async function ensureAdminExists(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  const production = isProduction();

  if (!email) {
    throw new Error('ADMIN_EMAIL must be set in environment variables');
  }

  if (!production && !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  }

  const existing = await User.findOne({ email });
  const target = `${mongoose.connection.name}.users`;

  if (existing) {
    if (production) {
      return;
    }

    existing.role = 'ADMIN';
    existing.status = 'ACTIVE';
    const samePassword = await bcrypt.compare(password as string, existing.passwordHash);
    if (!samePassword) {
      existing.passwordHash = await bcrypt.hash(password as string, 12);
    }
    await existing.save();
    return;
  }

  if (!password) {
    throw new Error('ADMIN_PASSWORD must be set to create the initial admin account');
  }

  await User.create({
    name: 'Kitchen Admin',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'ADMIN',
    status: 'ACTIVE',
    refreshTokens: [],
  });
  console.log(`Admin account ready in ${target}`);
}

async function removeDummySales(): Promise<void> {
  const removed = await Sale.collection.deleteMany({
    $or: [{ submittedBy: { $exists: false } }, { submittedBy: null }],
  });
  if (removed.deletedCount) {
    console.log(`Removed ${removed.deletedCount} dummy sales record(s)`);
  }
}

export async function seedAdmin(): Promise<void> {
  if (isProduction()) {
    await ensureAdminExists();
    return;
  }

  await importUsersFromDefaultDb();
  await ensureAdminExists();
  await removeDummySales();
}
