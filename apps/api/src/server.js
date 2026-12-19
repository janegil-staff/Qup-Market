// apps/api/src/server.js
import mongoose from 'mongoose';
import app from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { startJobs } from './services/jobs.js';

await connectDb();
const stopJobs = startJobs();
const server = app.listen(env.port, () => {
  console.log(`🚀 Qup Market API on port ${env.port} (${env.isProd ? 'production' : 'development'})`);
});

// DigitalOcean sends SIGTERM when it replaces the container
const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down`);
  stopJobs();
  server.close(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
