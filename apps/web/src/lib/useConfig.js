// apps/web/src/lib/useConfig.js
'use client';
import { useEffect, useState } from 'react';
import { API_URL } from './config';
import { DEFAULT_CONFIG } from './fees';

let cached = null;
let pending = null;

export function useConfig() {
  const [config, setConfig] = useState(cached || DEFAULT_CONFIG);
  useEffect(() => {
    if (cached) return;
    pending ||= fetch(`${API_URL}/api/config`)
      .then((r) => r.json())
      .then((c) => (cached = c))
      .catch(() => DEFAULT_CONFIG);
    pending.then((c) => setConfig(c || DEFAULT_CONFIG));
  }, []);
  return config;
}
