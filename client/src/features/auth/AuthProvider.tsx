import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext } from '@/features/auth/useAuth';
import { authGateway } from '@/shared/api/authGateway';
import { registerRefreshHandler, setAccessToken } from '@/shared/api/httpClient';
import {
  isAuthSessionResponse,
  type LoginPayload,
  type SignupPayload,
  type SignupResponse,
  type UpdateProfilePayload,
  type UserProfile,
} from '@/shared/contracts/auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    registerRefreshHandler(async () => {
      const session = await authGateway.refreshSession();
      if (!session) {
        setUser(null);
        return null;
      }
      setUser(session.user);
      return session.accessToken;
    });

    let active = true;
    authGateway
      .refreshSession()
      .then((session) => {
        if (!active) return;
        setUser(session ? session.user : null);
      })
      .catch(() => {
        if (!active) return;
        setAccessToken(null);
        setUser(null);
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

  const login = useCallback(async (payload: LoginPayload): Promise<UserProfile> => {
    const session = await authGateway.login(payload);
    setUser(session.user);
    return session.user;
  }, []);

  const signup = useCallback(async (payload: SignupPayload): Promise<SignupResponse> => {
    const res = await authGateway.signup(payload);
    if (isAuthSessionResponse(res)) {
      setUser(res.user);
    } else {
      setUser(null);
    }
    return res;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await authGateway.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<UserProfile> => {
      const updated = await authGateway.updateProfile(payload);
      setUser(updated);
      return updated;
    },
    [],
  );

  const refreshUser = useCallback(async (): Promise<void> => {
    const profile = await authGateway.getProfile();
    setUser(profile);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      signup,
      logout,
      updateProfile,
      refreshUser,
    }),
    [user, isLoading, login, signup, logout, updateProfile, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
