// apps/api/src/server.js
import app from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { startJobs } from './services/jobs.js';

await connectDb();
startJobs();
app.listen(env.port, () => {
  console.log(`🚀 Qup Market API on http://localhost:${env.port}`);
});
