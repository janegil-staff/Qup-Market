// apps/mobile/src/lib/api.js
import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';

const TOKEN_KEY = 'qm_token';
let cachedToken = null;

export async function loadToken() {
  cachedToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return cachedToken;
}

export async function saveToken(token) {
  cachedToken = token || null;
  if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

function networkError(cause) {
  const err = new Error(`Can't reach Qup Market. Check your connection (API: ${API_URL}).`);
  err.network = true;
  err.cause = cause;
  if (__DEV__ && cause) console.warn('[api] request failed:', cause?.message || cause);
  return err;
}

function httpError(status, data) {
  const err = new Error(data.error || `Request failed (${status})`);
  err.status = status;
  err.code = data.code;
  err.data = data;
  return err;
}

function parse(text) {
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

/**
 * Multipart uploads go through XMLHttpRequest. Expo's fetch (the global fetch
 * since SDK 58) doesn't accept React Native file parts ({ uri, name, type }),
 * while XHR still uploads them straight from disk.
 */
function sendForm(url, method, form, headers) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.timeout = 120000;
    xhr.onload = () => {
      const data = parse(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(httpError(xhr.status, data));
    };
    xhr.onerror = () => reject(networkError(new Error('XHR network error')));
    xhr.ontimeout = () => reject(networkError(new Error('Upload timed out')));
    xhr.send(form);
  });
}

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const baseHeaders = {
    Accept: 'application/json',
    ...(cachedToken ? { Authorization: `Bearer ${cachedToken}` } : {}),
    ...headers,
  };

  if (isForm) return sendForm(`${API_URL}${path}`, method, body, baseHeaders);

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...baseHeaders },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    throw networkError(cause);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw httpError(res.status, data);
  return data;
}
