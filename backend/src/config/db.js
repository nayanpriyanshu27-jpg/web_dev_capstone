import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let usingInMemory = false;

export function isUsingInMemoryDb() {
  return usingInMemory;
}

export async function connectDB() {
  const shouldUseMemory =
    env.useInMemoryDb || (!env.mongodbUri && env.nodeEnv !== 'production');

  if (shouldUseMemory) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    usingInMemory = true;
    console.log(`[DB] Connected to in-memory MongoDB at ${uri}`);
    return mongoose.connection;
  }

  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is required when USE_IN_MEMORY_DB is false.');
  }

  await mongoose.connect(env.mongodbUri);
  usingInMemory = false;
  console.log('[DB] Connected to MongoDB');
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
