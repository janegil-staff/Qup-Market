// apps/mobile/src/context/AuthContext.js
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, loadToken, saveToken } from '@/lib/api';
import { unregisterPush } from '@/lib/push';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      if (!(await loadToken())) return setUser(null);
      const { user: me } = await api('/api/auth/me');
      setUser(me);
    } catch (err) {
      if (err.status === 401) await saveToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password) => {
    const { token, user: u } = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    await saveToken(token);
    setUser(u);
  };

  const register = async (name, email, password) => {
    const { token, user: u } = await api('/api/auth/register', {
      method: 'POST',
      body: { name, email, password, country: 'NO' },
    });
    await saveToken(token);
    setUser(u);
  };

  const logout = async () => {
    await unregisterPush();
    await saveToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
