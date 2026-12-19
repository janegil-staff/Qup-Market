// apps/api/src/controllers/seedController.js
import { seedCounts, seedStatus, startClear, startSeed } from '../services/seedService.js';
import { DEMO_DOMAIN, DEMO_PASSWORD, PEOPLE } from '../services/seedData.js';

// GET /api/admin/seed  – counts, job progress and demo logins
export async function getSeed(_req, res, next) {
  try {
    res.json({
      counts: await seedCounts(),
      job: seedStatus(),
      logins: {
        password: DEMO_PASSWORD,
        buyer: `demo@${DEMO_DOMAIN}`,
        seller: `${PEOPLE[0].key}@${DEMO_DOMAIN}`,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/seed  – add demo data (runs in the background)
export function postSeed(_req, res, next) {
  try {
    startSeed();
    res.status(202).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/seed  – remove all demo data
export function deleteSeed(_req, res, next) {
  try {
    startClear();
    res.status(202).json({ ok: true });
  } catch (err) {
    next(err);
  }
}
