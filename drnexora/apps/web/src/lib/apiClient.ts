// src/lib/apiClient.ts
/**
 * Axios HTTP client with automatic JWT refresh.
 *
 * Problem solved (P1-02):
 *   Native fetch() with no refresh logic means expired access tokens (8h TTL)
 *   produce hard 401 errors. Clinic staff arriving for a late shift would hit
 *   401s on every request with no automatic recovery.
 *
 * Solution:
 *   Response interceptor catches 401s, attempts token refresh via the refresh
 *   token stored in Zustand, retries the original request with the new token.
 *   On refresh failure (expired refresh token) → logout + redirect to /login.
 *
 * Usage:
 *   import { apiClient } from '@/lib/apiClient';
 *   const { data } = await apiClient.get('/patients');
 *
 * The prescription api.ts and other service files continue to use their
 * own request() wrappers for now (they read from localStorage which this
 * client also writes to). Migrate to apiClient.get/post/patch/delete
 * incrementally as files are touched.
 */
import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

const API_BASE =
  (import.meta.env?.VITE_API_URL as string | undefined) ?? '/api/v1';

// ── Token storage helpers ─────────────────────────────────────────────────────

const TOKEN_KEY   = 'nexora_access_token';
const STORAGE_KEY = 'nexora-auth';       // Zustand persist key

function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function getRefreshToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { refreshToken?: string } };
    return parsed?.state?.refreshToken ?? null;
  } catch {
    return null;
  }
}

function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  // Also update Zustand persisted state so store is in sync
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { state?: { accessToken?: string } };
    if (parsed?.state) {
      parsed.state.accessToken = token;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // non-fatal
  }
}

function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(STORAGE_KEY);
}

// ── Axios instance ────────────────────────────────────────────────────────────

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
});

// ── Request interceptor: inject access token ──────────────────────────────────

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) => Promise.reject(error),
);

// ── Response interceptor: handle 401 → refresh → retry ───────────────────────

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeToRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function notifyRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

// Axios merges our custom _retry field — extend the config type locally
interface RetryConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error);

    const originalRequest = error.config as RetryConfig | undefined;

    // Only attempt refresh on 401, once per request, and not on auth endpoints
    const is401 = error.response?.status === 401;
    const alreadyRetried = originalRequest?._retry === true;
    const isAuthRoute = originalRequest?.url?.includes('/auth/');

    if (!is401 || alreadyRetried || isAuthRoute || !originalRequest) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();

    // No refresh token — log out immediately
    if (!refreshToken) {
      clearAuth();
      window.location.replace('/login');
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue request while a refresh is already in flight
      return new Promise((resolve) => {
        subscribeToRefresh((newToken: string) => {
          if (originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          }
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // POST /auth/refresh — backend expects refresh token in X-Refresh-Token header
      const { data } = await axios.post<{ accessToken: string }>(
        `${API_BASE}/auth/refresh`,
        {},
        { headers: { 'X-Refresh-Token': refreshToken } },
      );

      const newToken = data.accessToken;
      setAccessToken(newToken);
      notifyRefreshed(newToken);

      // Retry the original request with the fresh token
      if (originalRequest.headers) {
        originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
      }

      return apiClient(originalRequest);
    } catch (refreshError) {
      // Refresh token itself is expired or invalid → full logout
      clearAuth();
      window.location.replace('/login');
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
