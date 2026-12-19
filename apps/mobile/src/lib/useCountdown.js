// apps/mobile/src/lib/useCountdown.js
import { useEffect, useState } from 'react';

export function useCountdown(until) {
  const [left, setLeft] = useState(() => (until ? new Date(until).getTime() - Date.now() : 0));
  useEffect(() => {
    if (!until) return undefined;
    const tick = () => setLeft(new Date(until).getTime() - Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  const ms = Math.max(0, left);
  return { ms, text: `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}` };
}
