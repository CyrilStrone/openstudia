import { clearLegacyApiKey, readLegacyApiKey, setCachedApiKey } from '@local/features/storage/api-key';
import { clearLocalAppData } from '@local/features/storage/storage.collections';

import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { LoginPage } from './login-page';
import { ApiError, getAiKey, getMe, login as loginRequest, logout as logoutRequest, putAiKey } from '../api/api.client';

interface AuthContextValue {
  user: import('@openstudia/contracts').PublicUser;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function ProviderAuth({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthContextValue['user'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const legacyKeyRef = useRef(readLegacyApiKey());

  const syncApiKey = useCallback(async () => {
    let apiKey = await getAiKey();
    const legacyKey = legacyKeyRef.current.trim();
    if (!apiKey && legacyKey) {
      await putAiKey(legacyKey);
      apiKey = legacyKey;
      legacyKeyRef.current = '';
    }
    setCachedApiKey(apiKey);
  }, []);

  const loadCurrentUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const current = await getMe();
      await syncApiKey();
      clearLegacyApiKey();
      setUser(current);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        setUser(null);
      } else {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    } finally {
      setLoading(false);
    }
  }, [syncApiKey]);

  useEffect(() => {
    for (const key of Object.keys(window.localStorage)) {
      if (
        key.startsWith('openstudia:git-sync') ||
        key.startsWith('english-coach:git-sync') ||
        key === 'openstudia:device-id'
      ) {
        window.localStorage.removeItem(key);
      }
    }
    void loadCurrentUser();
  }, [loadCurrentUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await loginRequest({ email, password });
      await syncApiKey();
      clearLegacyApiKey();
      setUser(next);
    },
    [syncApiKey],
  );

  const logout = useCallback(async () => {
    await logoutRequest().catch(() => undefined);
    setCachedApiKey('');
    await clearLocalAppData().catch(() => undefined);
    window.location.reload();
  }, []);

  if (loading) {
    return (
      <main className='flex min-h-screen items-center justify-center p-6'>
        <div className='size-8 animate-spin rounded-full border-2 border-muted border-t-primary' />
      </main>
    );
  }

  if (error && !user) {
    return (
      <main className='flex min-h-screen items-center justify-center p-6'>
        <div className='w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm'>
          <h1 className='text-lg font-semibold'>Не удалось связаться с сервером</h1>
          <p className='mt-2 text-sm text-muted-foreground'>{error}</p>
          <button
            className='mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground'
            onClick={() => void loadCurrentUser()}
            type='button'
          >
            Повторить
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  return <AuthContext.Provider value={{ user, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within ProviderAuth');
  return context;
}
