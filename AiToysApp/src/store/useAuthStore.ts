/**
 * 用户认证状态管理
 */

import { create } from 'zustand';
import { authApi, type User, getStoredUser, getStoredToken, initializeAuth, storeUser } from '@/api/auth';

interface AuthState {
  // 状态
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // 操作
  initialize: () => Promise<void>;
  login: (username: string, password: string) => Promise<boolean>;
  register: (data: { username: string; password: string; nickname?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (data: { nickname?: string; phone?: string; email?: string }) => Promise<boolean>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  fetchCurrentUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoggedIn: false,
  isLoading: false,
  isInitialized: false,
  error: null,

  initialize: async () => {
    if (get().isInitialized) return;
    
    try {
      const { token, user } = await initializeAuth();
      set({
        token,
        user,
        isLoggedIn: !!token,
        isInitialized: true,
      });
    } catch (error) {
      set({ isInitialized: true });
    }
  },

  login: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login({ username, password });
      set({
        user: response.user,
        token: response.token,
        isLoggedIn: true,
        isLoading: false,
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '登录失败',
        isLoggedIn: false, // 修复：失败时应该是 false
        isLoading: false,
      });
      return false;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      console.log('[AuthStore] Register request:', data);
      const result = await authApi.register(data);
      console.log('[AuthStore] Register result:', result);
      console.log('[AuthStore] Register result type:', typeof result);
      console.log('[AuthStore] Register result keys:', result ? Object.keys(result) : 'null');
      
      // apiClient.post 返回的是 response.data，注册成功会返回用户信息
      if (result && typeof result === 'object' && 'id' in result) {
        console.log('[AuthStore] Register success, returning true');
        set({ isLoading: false });
        return true;
      }
      console.log('[AuthStore] Register failed: invalid result');
      set({ error: '注册失败', isLoading: false });
      return false;
    } catch (error: any) {
      console.error('[AuthStore] Register error:', error);
      console.error('[AuthStore] Register error message:', error?.message);
      set({
        error: error.message || '注册失败',
        isLoading: false,
      });
      return false;
    }
  },

  logout: async () => {
    await authApi.logout();
    set({
      user: null,
      token: null,
      isLoggedIn: false,
      error: null,
    });
  },

  updateUser: async (data) => {
    const { user } = get();
    if (!user) return false;

    set({ isLoading: true, error: null });
    try {
      await authApi.updateUser(user.id, data);
      // 更新本地用户数据并保存到 AsyncStorage
      const updatedUser = { ...user, ...data };
      await storeUser(updatedUser);
      set({
        user: updatedUser,
        isLoading: false,
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '更新失败',
        isLoading: false,
      });
      return false;
    }
  },

  changePassword: async (oldPassword, newPassword) => {
    const { user } = get();
    if (!user) return false;

    set({ isLoading: true, error: null });
    try {
      await authApi.changePassword(user.id, { oldPassword, newPassword });
      set({ isLoading: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '修改密码失败',
        isLoading: false,
      });
      return false;
    }
  },

  fetchCurrentUser: async () => {
    const user = await getStoredUser();
    const token = await getStoredToken();
    if (user && token) {
      set({ user, token, isLoggedIn: true });
    }
  },

  clearError: () => set({ error: null }),
}));
