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
import { clearStorage } from '@/utils/storage';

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
      // 任务规范：登录成功后记录账号摘要（child/device/habit）到多账号列表
      try {
        const extras = await collectAccountExtras();
        await recordAccountLogin(response.user, extras);
      } catch (e) {
        console.warn('[AuthStore] recordAccountLogin failed:', e);
      }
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
      // 任务规范：切换账号后也记录一份摘要（新账号的）
      try {
        const extras = await collectAccountExtras();
        await recordAccountLogin(response.user, extras);
      } catch (e) {
        console.warn('[AuthStore] recordAccountLogin (switch) failed:', e);
      }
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

    // 包装函数：吞掉单个 store reset 失败，避免整体拒绝
    const safeReset = (label: string, fn: () => void) => {
      try {
        fn();
      } catch (e) {
        console.warn(`[AuthStore] ${label} reset failed`, e);
      }
    };
    const safeAwait = async (label: string, p: Promise<unknown>) => {
      try {
        await p;
      } catch (e) {
        console.warn(`[AuthStore] ${label} failed`, e);
      }
    };

    // 1. 服务器注销（这一步如果失败，剩余步骤仅打 warn，不让整个函数 throw）
    try {
      console.log('[AuthStore] calling DELETE /users/' + user.id);
      await authApi.deactivateAccount(user.id);
      console.log('[AuthStore] DELETE succeeded');
    } catch (e) {
      console.warn('[AuthStore] DELETE /users failed (will continue cleanup)', e);
      // 继续走清理
    }

    // 2. 清理 token 与本地用户（authApi.logout 内部已 try-catch）
    await safeAwait('authApi.logout', authApi.logout());

    // 3. 更新 store 状态
    try {
      set({
        user: null,
        token: null,
        isLoggedIn: false,
        isLoading: false,
        isInitialized: true,
        error: null,
      });
    } catch (e) {
      console.warn('[AuthStore] set state failed', e);
    }

    // 4. 清空 AsyncStorage
    await safeAwait('clearStorage', clearStorage());
    console.log('[AuthStore] clearStorage done');

    // 5. 重置所有业务 Store 到 initialState（单个失败不影响整体）
    try {
      // 用静态 import 替代 require + dynamic import，避免 Metro/Hermes 环境差异
      // （require 在 RN/Expo 中稳定，但 dynamic import 在某些 config 下会 reject）
      const stores = await import('./resetAllStores');
      safeReset('useChildStore', () => stores.useChildStore.getState().clearChildren());
      safeReset('useDeviceStore', () => stores.useDeviceStore.setState({ devices: [], currentDevice: null } as any));
      safeReset('useDeviceStoreV2', () => stores.useDeviceStoreV2.setState({ devices: [], currentDeviceId: null } as any));
      safeReset('useHabitStore', () => {
        const s = stores.useHabitStore.getState() as any;
        if (s.reset) s.reset();
      });
      safeReset('useHabitStoreV2', () => {
        const s = stores.useHabitStoreV2.getState() as any;
        if (s.reset) s.reset();
      });
      safeReset('usePointsStore', () => stores.usePointsStore.getState().reset());
      safeReset('useAlertStore', () => stores.useAlertStore.getState().reset());
      safeReset('usePostureStore', () => stores.usePostureStore.getState().reset());
      safeReset('useNoticeStore', () => stores.useNoticeStore.getState().reset());
      safeReset('useFavoriteQuoteStore', () =>
        stores.useFavoriteQuoteStore.setState({ byChild: {}, isLoading: false } as any),
      );
      safeReset('useSyncStore', () => {
        const s = stores.useSyncStore.getState() as any;
        if (s.reset) s.reset();
      });
      safeReset('useChatStore', () => {
        const s = stores.useChatStore.getState() as any;
        if (s.reset) s.reset();
      });
      console.log('[AuthStore] all stores reset');
    } catch (e) {
      console.warn('[AuthStore] reset stores (import phase) failed', e);
    }

    // 6. 写入"已注销"标志
    try {
      const AsyncStorage = (
        await import('@react-native-async-storage/async-storage')
      ).default;
      await AsyncStorage.setItem('@aitoys:deactivated', '1');
    } catch (e) {
      console.warn('[AuthStore] write deactivated flag failed', e);
    }

    // 7. 注销登录记录（多账号列表）
    try {
      const username = user.username || user.email || user.phone;
      if (username) {
        await removeAccountRecord(username);
      }
    } catch (e) {
      console.warn('[AuthStore] removeAccountRecord failed', e);
    }

    return true;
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

// 任务规范：从当前已登录账号的各 store 读取摘要信息
// 用于在多账号列表里显示 "设备 / 习惯" 等
async function collectAccountExtras() {
  const out: {
    childName?: string;
    childBirthday?: string;
    deviceName?: string;
    deviceId?: string;
    habitCount?: number;
    totalPoints?: number;
  } = {};

  try {
    const { useChildStore } = await import('./useChildStore');
    const child = useChildStore.getState().currentChild;
    if (child) {
      out.childName = (child as any).name || (child as any).nickname;
      out.childBirthday = (child as any).birthday;
    }
  } catch {}

  try {
    const { useDeviceStore } = await import('./useDeviceStore');
    const dev = useDeviceStore.getState().currentDevice;
    if (dev) {
      out.deviceName = (dev as any).deviceName || (dev as any).name;
      out.deviceId = (dev as any).id;
    }
  } catch {}

  try {
    const { useHabitStore } = await import('./useHabitStore');
    const state: any = useHabitStore.getState();
    const habits: any[] = state?.habits ?? state?.items ?? [];
    out.habitCount = habits.length;
  } catch {}

  try {
    const { usePointsStore } = await import('./usePointsStore');
    const pts = usePointsStore.getState();
    out.totalPoints = (pts as any).total ?? (pts as any).balance ?? (pts as any).points;
  } catch {}

  return out;
}
