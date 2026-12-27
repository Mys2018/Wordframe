import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/shared/api/client';
import { useContent } from './ContentContext';
import type { AccountUser, AppState } from '@/shared/types';

interface AuthContextValue {
  user: AccountUser | null;
  remoteProgress: AppState | null;
  remoteProgressVersion: number;
  loading: boolean;
  error: string | null;
  guestMode: boolean;
  requiresAuth: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  login: (name: string, password: string) => Promise<void>;
  register: (name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { config, loading: contentLoading } = useContent();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [remoteProgress, setRemoteProgress] = useState<AppState | null>(null);
  const [remoteProgressVersion, setRemoteProgressVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState(false);

  useEffect(() => {
    if (contentLoading) return;
    if (!config.accounts) {
      setUser(null);
      setRemoteProgress(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    setLoading(true);
    setError(null);

    const loadMe = (attempt: number) => {
      api
        .getMe()
        .then((res) => {
          if (cancelled) return;
          if (!res || typeof res !== 'object' || !('user' in res)) {
            throw new Error('Invalid session payload');
          }
          setUser(res.user);
          setRemoteProgress(res.progress);
          setRemoteProgressVersion(typeof res.progressVersion === 'number' ? res.progressVersion : 0);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          if (attempt < 1) {
            timerId = setTimeout(() => loadMe(attempt + 1), 500);
            return;
          }
          setError('Не удалось связаться с сервером. Обнови страницу.');
          setLoading(false);
        });
    };

    loadMe(0);
    return () => {
      cancelled = true;
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [config.accounts, contentLoading]);

  const login = useCallback(async (name: string, password: string) => {
    const res = await api.login(name, password);
    setGuestMode(false);
    setUser(res.user);
    setRemoteProgress(res.progress);
    setRemoteProgressVersion(typeof res.progressVersion === 'number' ? res.progressVersion : 0);
  }, []);

  const register = useCallback(async (name: string, password: string) => {
    const res = await api.register(name, password);
    setGuestMode(false);
    setUser(res.user);
    setRemoteProgress(res.progress);
    setRemoteProgressVersion(typeof res.progressVersion === 'number' ? res.progressVersion : 0);
  }, []);

  const enterGuestMode = useCallback(() => setGuestMode(true), []);
  const exitGuestMode = useCallback(() => setGuestMode(false), []);

  const logout = useCallback(async () => {
    await api.logout();
    window.location.reload();
  }, []);

  const logoutAll = useCallback(async () => {
    await api.logoutAll();
    window.location.reload();
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await api.changePassword(currentPassword, newPassword);
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    await api.deleteAccount(password);
    window.location.reload();
  }, []);

  const requiresAuth = Boolean(config.accounts && !loading && !error && !user && !guestMode);

  return (
    <AuthContext.Provider
      value={{
        user,
        remoteProgress,
        remoteProgressVersion,
        loading,
        error,
        guestMode,
        requiresAuth,
        enterGuestMode,
        exitGuestMode,
        login,
        register,
        logout,
        logoutAll,
        changePassword,
        deleteAccount,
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
