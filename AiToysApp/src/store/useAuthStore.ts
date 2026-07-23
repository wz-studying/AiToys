/**
 * 用户认证状态管理
 */

import { create } from 'zustand';
import {
  authApi,
  type User,
  type AccountRecord,
  getStoredUser,
  getStoredToken,
  initializeAuth,
  storeUser,
  recordAccountLogin,
  getAccountRecords,
  removeAccountRecord,
} from '@/api/auth';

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
  switchAccountTo: (username: string, password: string) => Promise<boolean>;
  switchAccountToNew: (username: string, password: string) => Promise<boolean>;
  updateUser: (data: { nickname?: string; phone?: string; email?: string }) => Promise<boolean>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  deactivateAccount: () => Promise<boolean>;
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
    // 清理儿童数据
    const { clearChildren } = require('./useChildStore').useChildStore.getState();
    clearChildren();
  },

  // 切换到指定账号（先清空当前登录态，再重新登录）
  // 同时也是"添加新账号"的入口，逻辑统一
  switchAccountTo: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      // 先清掉当前账号的本地凭据，避免 token 短暂残留
      await authApi.logout();
      // 清理儿童数据，确保切换账号后重新拉取
      const { clearChildren } = require('./useChildStore').useChildStore.getState();
      clearChildren();
      const response = await authApi.login({ username, password });
      set({
        user: response.user,
        token: response.token,
        isLoggedIn: true,
        isLoading: false,
      });
      return true;
    } catch (error: any) {
      // 登录失败时恢复 loggedIn=false（token 已被清空）
      set({
        error: error.message || '切换账号失败',
        isLoggedIn: false,
        isLoading: false,
      });
      return false;
    }
  },

  switchAccountToNew: async (username, password) => {
    // 与 switchAccountTo 复用同一实现，区分仅用于语义
    return get().switchAccountTo(username, password);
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

  deactivateAccount: async () => {
    const { user } = get();
    if (!user) return false;

    console.log('[AuthStore] deactivateAccount called, userId:', user.id);
    set({ isLoading: true, error: null });
    try {
      console.log('[AuthStore] calling DELETE /users/' + user.id);
      await authApi.deactivateAccount(user.id);
      console.log('[AuthStore] DELETE succeeded, clearing auth...');
      await authApi.logout();
      set({
        user: null,
        token: null,
        isLoggedIn: false,
        isLoading: false,
        isInitialized: true,
        error: null,
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '注销失败，请稍后重试',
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
