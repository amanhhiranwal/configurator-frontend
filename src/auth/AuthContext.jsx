import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth, setUnauthorizedHandler, tokenStore } from '../api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { user, permissions }
  const [loading, setLoading] = useState(!!tokenStore.get());

  useEffect(() => {
    setUnauthorizedHandler(() => setSession(null));
    if (!tokenStore.get()) return;
    auth
      .me()
      .then(setSession)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await auth.login(email, password);
    tokenStore.set(res.token);
    setSession({ user: res.user, permissions: res.permissions });
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      permissions: session?.permissions ?? [],
      loading,
      login,
      logout,
      can: (permission) => !!session?.permissions.includes(permission),
    }),
    [session, loading, login, logout],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
