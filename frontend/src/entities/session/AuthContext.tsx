import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/shared/api/client';
import { useContent } from './ContentContext';
import type { AccountUser, AppState } from '@/shared/types';

interface AuthContextValue {
  user: AccountUser | null;
  remoteProgress: AppState | null;
  loading: boolean;
  error: string | null;
  requiresAuth: boolean;
  login: (name: string, password: string) => Promise<void>;
  register: (name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { config, loading: contentLoading } = useContent();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [remoteProgress, setRemoteProgress] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (contentLoading) return;
    if (!config.accounts) {
      setUser(null);
      setRemoteProgress(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getMe()
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setRemoteProgress(res.progress);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Не удалось связаться с сервером. Обнови страницу.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [config.accounts, contentLoading]);

  const login = useCallback(async (name: string, password: string) => {
    const res = await api.login(name, password);
    setUser(res.user);
    setRemoteProgress(res.progress);
  }, []);

  const register = useCallback(async (name: string, password: string) => {
    const res = await api.register(name, password);
    setUser(res.user);
    setRemoteProgress(res.progress);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    window.location.reload();
  }, []);

  const requiresAuth = Boolean(config.accounts && !loading && !error && !user);

  return (
    <AuthContext.Provider
      value={{
        user,
        remoteProgress,
        loading,
        error,
        requiresAuth,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
