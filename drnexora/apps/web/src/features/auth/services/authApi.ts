// src/features/auth/services/authApi.ts
import { apiClient } from '../../../lib/apiClient';
import type { AuthUser } from '../store/authStore';

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
  user: AuthUser;
}

export class AuthApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
  try {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    return data;
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'response' in err &&
      typeof (err as { response?: { status?: number; data?: { message?: string } } }).response === 'object'
    ) {
      const e = err as { response: { status: number; data: { message?: string } } };
      throw new AuthApiError(e.response.status, e.response.data?.message ?? 'Login failed');
    }
    throw new AuthApiError(0, 'Network error — please check your connection');
  }
}

export async function logoutApi(): Promise<void> {
  try {
    await apiClient.post('/auth/logout', {});
  } catch {
    // Logout errors are non-fatal — we clear local state regardless
  }
}
