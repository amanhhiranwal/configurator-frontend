import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth, setUnauthorizedHandler, tokenStore } from '../api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { user, permissions }
  const [loading, setLoading] = useState(!!tokenStore.get());
  const [expired, setExpired] = useState(false); // the server rejected our token

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setExpired(true);
    });
    if (!tokenStore.get()) return;
    auth
      .me()
      .then(setSession)
      .catch(() => {}) // a 401 is already handled above; other errors keep the token
      .finally(() => setLoading(false));
  }, []);

  // Sign out in one tab signs out the others.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'auth.token' && !e.newValue) setSession(null);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await auth.login(email, password);
    tokenStore.set(res.token);
    setExpired(false);
    setSession({ user: res.user, permissions: res.permissions });
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setExpired(false);
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      permissions: session?.permissions ?? [],
      loading,
      expired,
      login,
      logout,
      can: (permission) => !!session?.permissions.includes(permission),
    }),
    [session, loading, expired, login, logout],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}