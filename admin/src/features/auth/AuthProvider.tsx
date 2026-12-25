import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext } from '@/features/auth/useAuth';
import { adminGateway } from '@/shared/api/adminGateway';
import { registerRefreshHandler, setAccessToken } from '@/shared/api/httpClient';
import type { AdminUserProfile, LoginPayload } from '@/shared/contracts/auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    registerRefreshHandler(async () => {
      const session = await adminGateway.refreshSession();
      if (!session) {
        setAdminUser(null);
        return null;
      }
      setAdminUser(session.user);
      return session.accessToken;
    });

    let active = true;
    adminGateway
      .refreshSession()
      .then((session) => {
        if (!active) return;
        setAdminUser(session ? session.user : null);
      })
      .catch(() => {
        if (!active) return;
        setAccessToken(null);
        setAdminUser(null);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      registerRefreshHandler(null);
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<AdminUserProfile> => {
    const session = await adminGateway.login(payload);
    setAdminUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await adminGateway.logout();
    setAdminUser(null);
  }, []);

  const value = useMemo(
    () => ({
      adminUser,
      isLoading,
      isAuthenticated: Boolean(adminUser),
      login,
      logout,
    }),
    [adminUser, isLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
