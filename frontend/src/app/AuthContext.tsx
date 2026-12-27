import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ACCESS_TOKEN_KEY,
  ApiSuccessResponse,
  apiClient,
  REFRESH_TOKEN_KEY,
  SESSION_EXPIRED_EVENT,
  USER_STORAGE_KEY
} from '../lib/apiClient';
import {
  DEFAULT_ROLE_LABELS,
  RoleLabelsMap,
  UserProfile,
  VaiTroHeThong
} from '../types/qlcv';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isManagerOrAdmin: boolean;
  isAdmin: boolean;
  isLeader: boolean;
  roleLabels: RoleLabelsMap;
  getRoleLabel: (role?: VaiTroHeThong | string | null) => string;
  refreshRoleLabels: () => Promise<void>;
  login: (email: string, matKhau: string) => Promise<void>;
  register: (payload: {
    ho_ten: string;
    email: string;
    mat_khau: string;
    so_dien_thoai?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(ACCESS_TOKEN_KEY)
  );
  const [user, setUser] = useState<UserProfile | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(token));
  const [roleLabels, setRoleLabels] = useState<RoleLabelsMap>(DEFAULT_ROLE_LABELS);

  const refreshRoleLabels = useCallback(async () => {
    try {
      const res = await apiClient.get<ApiSuccessResponse<RoleLabelsMap>>('/public/role-labels');
      if (res.data?.data) {
        setRoleLabels({ ...DEFAULT_ROLE_LABELS, ...res.data.data });
      }
    } catch {
      // keep default role labels on network error
    }
  }, []);

  useEffect(() => {
    void refreshRoleLabels();
  }, [refreshRoleLabels]);

  const getRoleLabel = useCallback(
    (role?: VaiTroHeThong | string | null): string => {
      if (!role) return '';
      if (role in roleLabels) {
        return roleLabels[role as VaiTroHeThong];
      }
      return String(role);
    },
    [roleLabels]
  );

  const refreshProfile = useCallback(async () => {
    const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<ApiSuccessResponse<UserProfile>>('/auth/me');
      setUser(res.data.data);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data.data));
    } catch {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void refreshProfile();
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setToken(null);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  const login = async (email: string, matKhau: string) => {
    const res = await apiClient.post<
      ApiSuccessResponse<{ accessToken: string; refreshToken?: string; user: UserProfile }>
    >('/auth/login', { email, mat_khau: matKhau });
    const { accessToken, refreshToken, user: loggedUser } = res.data.data;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedUser));
    setToken(accessToken);
    setUser(loggedUser);
  };

  const register = async (payload: {
    ho_ten: string;
    email: string;
    mat_khau: string;
    so_dien_thoai?: string;
  }) => {
    await apiClient.post('/auth/register', payload);
  };

  const logout = async () => {
    try {
      const storedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY);
      await apiClient.post('/auth/logout', storedRefresh ? { refreshToken: storedRefresh } : {});
    } catch {
      // ignore network error during logout
    }
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.vai_tro_he_thong === 'ADMIN';
  const isLeader = user?.vai_tro_he_thong === 'LANH_DAO';
  const isManagerOrAdmin =
    user?.vai_tro_he_thong === 'ADMIN' ||
    user?.vai_tro_he_thong === 'LANH_DAO' ||
    user?.vai_tro_he_thong === 'DIEU_PHOI';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isManagerOrAdmin,
        isAdmin,
        isLeader,
        roleLabels,
        getRoleLabel,
        refreshRoleLabels,
        login,
        register,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
