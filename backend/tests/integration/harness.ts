import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDB } from '../../src/config/db';
import { resetHomeSnapshotCache } from '../../src/controllers/home.controller';
import { Method } from '../../src/models/Method';
import { Recipe } from '../../src/models/Recipe';
import { Sale } from '../../src/models/Sale';
import { User } from '../../src/models/User';

export const ADMIN_EMAIL = 'it-admin@cafe.test';
export const ADMIN_PASSWORD = 'ItAdminPass1!';
export const WORKER_PASSWORD = 'WorkerPass1!';

const JPEG = 'data:image/jpeg;base64,aGVsbG8=';

let mongo: MongoMemoryServer | null = null;
let app: Express | null = null;
let refs = 0;

export function getApp(): Express {
  if (!app) {
    throw new Error('Integration app is not started');
  }
  return app;
}

export async function startIntegrationApp(): Promise<Express> {
  refs += 1;
  if (app) {
    await resetFixtures();
    return app;
  }

  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB = 'ck_integration';
  await connectDB();
  app = createApp();
  await resetFixtures();
  return app;
}

export async function stopIntegrationApp(): Promise<void> {
  refs -= 1;
  if (refs > 0) {
    return;
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (mongo) {
    await mongo.stop();
    mongo = null;
  }
  app = null;
}

export async function resetFixtures(): Promise<void> {
  resetHomeSnapshotCache();
  await Promise.all([
    User.deleteMany({}),
    Recipe.deleteMany({}),
    Sale.deleteMany({}),
    Method.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 4);
  await User.create({
    name: 'Kitchen Admin',
    email: ADMIN_EMAIL,
    passwordHash,
    role: 'ADMIN',
    status: 'ACTIVE',
    refreshTokens: [],
  });

  const old = new Date('2024-01-15T10:00:00.000Z');
  const mid = new Date('2025-06-01T10:00:00.000Z');
  const newest = new Date('2026-08-01T10:00:00.000Z');

  const created = await Recipe.create([
    {
      name: 'Avocado Salad',
      description: 'Fresh salad bowl',
      category: 'salad',
      price: { regular: 90 },
      prepTime: '8 min',
      cookTime: '0 min',
      serving: 1,
      isVeg: true,
      ingredients: ['avocado', 'greens'],
      preparation: ['chop', 'toss'],
      note: '',
      image: JPEG,
      sources: { sauce: 'Lemon dressing', filling: 'n/a' },
    },
    {
      name: 'Zesty Burger',
      description: 'Veg burger with mayo',
      category: 'burger',
      price: { regular: 150 },
      prepTime: '10 min',
      cookTime: '8 min',
      serving: 1,
      isVeg: true,
      ingredients: ['bun', 'patty'],
      preparation: ['grill', 'assemble'],
      note: '',
      image: JPEG,
      sources: { sauce: 'Mayo', filling: 'Veg patty' },
    },
    {
      name: 'Chicken Pizza',
      description: 'Non-veg pizza',
      category: 'pizza',
      price: { regular: 250, large: 350 },
      prepTime: '15 min',
      cookTime: '12 min',
      serving: 2,
      isVeg: false,
      ingredients: ['base', 'chicken'],
      preparation: ['top', 'bake'],
      note: '',
      image: JPEG,
      sources: { sauce: 'Pizza sauce', filling: 'Chicken' },
    },
  ]);

  await Recipe.collection.updateOne({ _id: created[0]._id }, { $set: { createdAt: old, updatedAt: old } });
  await Recipe.collection.updateOne({ _id: created[2]._id }, { $set: { createdAt: mid, updatedAt: mid } });
  await Recipe.collection.updateOne({ _id: created[1]._id }, { $set: { createdAt: newest, updatedAt: newest } });

  await Method.create({
    category: 'burger',
    sauce: 'Mayo, Peri peri',
    fillings: 'Veg patty, Chicken patty',
    method: '1. Toast bun\n2. Add patty\n3. Sauce and serve\n✔ Keep sauce cold',
  });
}

export async function login(email: string, password: string) {
  const res = await request(getApp()).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    user: res.body.user as { id: string; role: string; status: string; email: string },
    cookies: cookieHeader(res),
  };
}

export async function loginAdmin() {
  return login(ADMIN_EMAIL, ADMIN_PASSWORD);
}

export async function registerAndApproveWorker(email: string) {
  await request(getApp()).post('/api/auth/register').send({
    name: 'Floor Worker',
    email,
    password: WORKER_PASSWORD,
  });
  const admin = await loginAdmin();
  const workers = await request(getApp()).get('/api/admin/workers').set(auth(admin));
  const worker = workers.body.workers.find((item: { email: string }) => item.email === email);
  await request(getApp()).patch(`/api/admin/workers/${worker.id}`).set(auth(admin)).send({ action: 'approve' });
  return login(email, WORKER_PASSWORD);
}

export function cookieHeader(res: request.Response): string {
  const raw = res.headers['set-cookie'];
  const list = !raw ? [] : Array.isArray(raw) ? raw : [raw];
  return list.map((item) => String(item).split(';')[0]).join('; ');
}

export function auth(session: { cookies: string }) {
  return { Cookie: session.cookies };
}
