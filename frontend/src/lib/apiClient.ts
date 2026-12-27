import axios, { AxiosError } from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
const backendOrigin = baseURL.replace(/\/api\/v1\/?$/, '');

export const ACCESS_TOKEN_KEY = 'qlcv_access_token';
export const REFRESH_TOKEN_KEY = 'qlcv_refresh_token';
export const USER_STORAGE_KEY = 'qlcv_user';
export const SESSION_EXPIRED_EVENT = 'qlcv:session-expired';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

type LoadingListener = (activeCount: number) => void;
const loadingListeners = new Set<LoadingListener>();
let activeRequests = 0;

function notifyLoadingListeners(): void {
  for (const listener of loadingListeners) {
    listener(activeRequests);
  }
}

export function subscribeNetworkLoading(listener: LoadingListener): () => void {
  loadingListeners.add(listener);
  listener(activeRequests);
  return () => {
    loadingListeners.delete(listener);
  };
}

export function resolveBackendAssetUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${backendOrigin}${url.startsWith('/') ? url : `/${url}`}`;
}

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 65000,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use(
  (config) => {
    activeRequests += 1;
    notifyLoadingListeners();
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyLoadingListeners();
    return Promise.reject(error);
  }
);

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const storedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY);
      const res = await axios.post<
        ApiSuccessResponse<{ accessToken: string; user: unknown }>
      >(
        `${baseURL}/auth/refresh`,
        storedRefresh ? { refreshToken: storedRefresh } : {},
        { withCredentials: true, timeout: 25000 }
      );
      const { accessToken, user } = res.data.data;
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }
      return accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

function clearAuthSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
}

apiClient.interceptors.response.use(
  (response) => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyLoadingListeners();
    return response;
  },
  async (error) => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyLoadingListeners();

    if (axios.isAxiosError(error) && error.response?.status === 401 && error.config) {
      const originalConfig = error.config as typeof error.config & { _retry?: boolean };
      const reqUrl = String(originalConfig.url || '');
      const isAuthEndpoint =
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/auth/register') ||
        reqUrl.includes('/auth/refresh') ||
        reqUrl.includes('/auth/forgot-password') ||
        reqUrl.includes('/auth/reset-password');

      if (!isAuthEndpoint && !originalConfig._retry) {
        originalConfig._retry = true;
        const newAccess = await tryRefreshAccessToken();
        if (newAccess) {
          originalConfig.headers = originalConfig.headers ?? {};
          originalConfig.headers.Authorization = `Bearer ${newAccess}`;
          return apiClient(originalConfig);
        }
        clearAuthSession();
      } else if (reqUrl.includes('/auth/me')) {
        clearAuthSession();
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi hệ thống'): string {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<ApiErrorResponse>;
    if (axErr.response?.data?.error?.message) {
      return axErr.response.data.error.message;
    }
    if (axErr.message) {
      return axErr.message;
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}
