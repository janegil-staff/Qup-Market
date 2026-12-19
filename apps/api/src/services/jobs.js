// apps/api/src/services/jobs.js
import { expireStaleOrders } from './orderService.js';
import { autoReleaseDueOrders } from './payoutService.js';
import { revealDueReviews } from './reviewService.js';

const JOBS = [
  { name: 'expireStaleOrders', fn: expireStaleOrders, everyMs: 60 * 1000 },
  { name: 'autoReleaseDueOrders', fn: autoReleaseDueOrders, everyMs: 5 * 60 * 1000 },
  { name: 'revealDueReviews', fn: revealDueReviews, everyMs: 15 * 60 * 1000 },
];

export function startJobs() {
  const timers = JOBS.map(({ name, fn, everyMs }) => {
    let running = false;
    const run = async () => {
      if (running) return; // don't overlap
      running = true;
      try {
        const n = await fn();
        if (n) console.log(`⏱  ${name}: ${n}`);
      } catch (err) {
        console.error(`Job ${name} failed:`, err.message);
      } finally {
        running = false;
      }
    };
    run();
    return setInterval(run, everyMs);
  });
  return () => timers.forEach(clearInterval);
}
