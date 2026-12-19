// apps/mobile/src/components/sell/useSellerStatus.js
import { useCallback, useEffect, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { api } from '@/lib/api';

export function useSellerStatus(enabled = true) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setStatus(await api('/api/connect/status'));
    } catch {
      setStatus({ connected: false, canSell: false });
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { status, loading, reload };
}

// Stripe onboarding opens in an in-app browser; when it closes we check the status again
export async function openOnboarding() {
  const { url } = await api('/api/connect/onboard', { method: 'POST' });
  await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: 'done' });
}

export async function openPayoutDashboard() {
  const { url } = await api('/api/connect/dashboard', { method: 'POST' });
  await WebBrowser.openBrowserAsync(url);
}
