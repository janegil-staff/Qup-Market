// apps/mobile/src/lib/fees.js
// Fee settings come from the API (GET /api/config), so the app always matches the server.
import { useEffect, useState } from 'react';
import { api } from './api';

export const DEFAULT_CONFIG = {
  stripeMode: 'test',
  fees: { buyerPercent: 5, buyerFixedOre: 1500, sellerPercent: 0 },
};

let cached = null;
let pending = null;

export function useConfig() {
  const [config, setConfig] = useState(cached || DEFAULT_CONFIG);
  useEffect(() => {
    if (cached) return;
    pending ||= api('/api/config')
      .then((c) => (cached = c))
      .catch(() => DEFAULT_CONFIG);
    pending.then((c) => setConfig(c || DEFAULT_CONFIG));
  }, []);
  return config;
}

export function buyerFee(itemOre, config = DEFAULT_CONFIG) {
  return Math.round((itemOre * config.fees.buyerPercent) / 100) + config.fees.buyerFixedOre;
}

export function sellerFee(itemOre, config = DEFAULT_CONFIG) {
  return Math.round((itemOre * config.fees.sellerPercent) / 100);
}
