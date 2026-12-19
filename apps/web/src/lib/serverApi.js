// apps/web/src/lib/serverApi.js
import { API_URL } from './config';

// Public data fetched on the server (no user token)
export async function serverGet(path, { revalidate = 30 } = {}) {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`API ${res.status}`);
    return res.json();
  } catch (err) {
    console.error('serverGet', path, err.message);
    return { error: true };
  }
}
