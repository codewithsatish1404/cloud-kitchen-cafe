import dns from 'dns';
import mongoose from 'mongoose';

const CONNECT_OPTIONS = {
  serverSelectionTimeoutMS: 20000,
  retryWrites: true,
  maxPoolSize: 10,
  minPoolSize: 1,
} as const;

/** Put the database name in the URI so Atlas stores data under CafeRecipes, not test. */
export function withDatabaseName(uri: string, dbName: string): string {
  const parsed = new URL(uri);
  if (!parsed.pathname || parsed.pathname === '/') {
    parsed.pathname = `/${dbName}`;
  }
  return parsed.toString();
}

export function appDbName(): string {
  return process.env.MONGODB_DB || 'CafeRecipes';
}

async function tryConnect(uri: string, dbName: string): Promise<void> {
  await mongoose.connect(withDatabaseName(uri, dbName), {
    ...CONNECT_OPTIONS,
    dbName,
  });
}

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);

  const uri = process.env.MONGODB_URI;
  const dbName = appDbName();

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  const delays = [0, 2000, 4000];
  let lastError: unknown;

  for (let attempt = 0; attempt < delays.length; attempt += 1) {
    if (delays[attempt] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }

    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }

      if (attempt === 0) {
        dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
      }

      await tryConnect(uri, dbName);
      console.log(`MongoDB connected: ${mongoose.connection.name}`);
      return;
    } catch (error) {
      lastError = error;
      console.warn(`MongoDB connect attempt ${attempt + 1} failed`);
    }
  }

  throw lastError;
}
