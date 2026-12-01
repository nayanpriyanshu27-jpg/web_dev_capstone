import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabaseIfEmpty } from './seedData.js';

async function run() {
  try {
    await connectDB();
    const result = await seedDatabaseIfEmpty({ force: true });
    console.log('[Seed] Complete:', result);
  } catch (err) {
    console.error('[Seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
