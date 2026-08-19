import dotenv from 'dotenv';
import path from 'path';
import { createApp } from './app';
import { connectDB } from './config/db';
import { seedAdmin } from './config/seed';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = createApp();
const port = Number(process.env.PORT) || 5000;

function assertAuthConfig(): void {
  const access = process.env.JWT_ACCESS_SECRET ?? '';
  const refresh = process.env.JWT_REFRESH_SECRET ?? '';
  if (!access || !refresh) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set');
  }
  if (access === refresh) {
    console.warn('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET should be different values');
  }
}

async function start(): Promise<void> {
  assertAuthConfig();
  await connectDB();
  await seedAdmin();
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
