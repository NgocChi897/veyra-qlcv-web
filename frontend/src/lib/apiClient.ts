import axios, { AxiosError } from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
const backendOrigin = baseURL.replace(/\/api\/v1\/?$/, '');

export const ACCESS_TOKEN_KEY = 'qlcv_access_token';
export const USER_STORAGE_KEY = 'qlcv_user';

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

apiClient.interceptors.response.use(
  (response) => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyLoadingListeners();
    return response;
  },
  (error) => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyLoadingListeners();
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
