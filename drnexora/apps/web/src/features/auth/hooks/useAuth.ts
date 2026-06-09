// src/features/auth/hooks/useAuth.ts
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { logoutApi } from '../services/authApi';

export function useAuth() {
  const store = useAuthStore();
  const navigate = useNavigate();

  const logout = useCallback(async () => {
    await logoutApi(); // apiClient injects token automatically
    store.logout();
    navigate('/login');
  }, [store, navigate]);

  return {
    user: store.user,
    isAuthenticated: store.isAuthenticated,
    accessToken: store.accessToken,
    logout,
  };
}
