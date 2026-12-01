import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabaseIfEmpty } from './utils/seedData.js';
import { createApp } from './app.js';

async function startServer() {
  await connectDB();
  const seedResult = await seedDatabaseIfEmpty();
  if (seedResult.seeded) {
    console.log('[Seed] Populated initial TravelMate dataset:', seedResult.counts);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[Server] TravelMate API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[Server] Startup failed:', err);
  process.exit(1);
});
