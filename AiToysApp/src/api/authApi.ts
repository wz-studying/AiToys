/**
 * 认证相关API接口
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, setAuthToken, getAuthToken } from './clientApi';
import type { ApiResponse } from '@/types';

// 用户信息
export interface User {
  id: number;
  username: string;
  nickname?: string;
  phone?: string;
  email?: string;
  avatar?: string;
  status: number;
  createdAt: string;
  updatedAt: string;
}

// 登录请求
export interface LoginRequest {
  username: string;
  password: string;
}

// 登录响应
export interface LoginResponse {
  token: string;
  user: User;
}

// 注册请求
export interface RegisterRequest {
  username: string;
  password: string;
  nickname?: string;
  phone?: string;
  email?: string;
}

// 更新用户请求
export interface UpdateUserRequest {
  nickname?: string;
  phone?: string;
  email?: string;
}

// 修改密码请求
export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

// Token 存储键
const TOKEN_KEY = '@aitoys_token';
const USER_KEY = '@aitoys_user';

// 本机账号记录（仅存用户名与最近一次登录时间等非敏感信息，密码不落盘）
export interface AccountRecord {
  id: number;
  username: string;
  nickname?: string;
  avatar?: string;
  lastLoginAt: string; // ISO 时间字符串
  /** 任务规范：孩子档案信息 */
  childName?: string;
  childBirthday?: string;
  /** 任务规范：当前绑定设备 */
  deviceName?: string;
  deviceId?: string;
  /** 任务规范：习惯数量 */
  habitCount?: number;
  /** 累计积分 */
  totalPoints?: number;
}

const ACCOUNTS_KEY = '@aitoys_account_records';
const ACTIVE_USERNAME_KEY = '@aitoys_active_username';

// 异步存储 token
export async function storeToken(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    setAuthToken(token);
  } catch (error) {
    console.error('Failed to store token:', error);
  }
}

// 异步存储用户信息
export async function storeUser(user: User): Promise<void> {
  try {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Failed to store user:', error);
  }
}

// 异步获取存储的 token
export async function getStoredToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get token:', error);
    return null;
  }
}

// 异步获取存储的用户信息
export async function getStoredUser(): Promise<User | null> {
  try {
    const userStr = await AsyncStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Failed to get user:', error);
    return null;
  }
}

// 清除存储
export async function clearAuth(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setAuthToken(null);
  } catch (error) {
    console.error('Failed to clear auth:', error);
    setAuthToken(null);
  }
}

// 初始化 token（异步）
export async function initializeAuth(): Promise<{ token: string | null; user: User | null }> {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    const userStr = await AsyncStorage.getItem(USER_KEY);
    
    if (token) {
      setAuthToken(token);
    }
    
    return {
      token,
      user: userStr ? JSON.parse(userStr) : null,
    };
  } catch (error) {
    console.error('Failed to initialize auth:', error);
    return { token: null, user: null };
  }
}

export const authApi = {
  /** 登录 */
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/users/login', data);
    if (response.token) {
      await storeToken(response.token);
      await storeUser(response.user);
      await recordAccountLogin(response.user);
    }
    return response;
  },

  /** 注册 */
  register: async (data: RegisterRequest): Promise<ApiResponse<User>> => {
    return apiClient.post<ApiResponse<User>>('/users/register', data);
  },

  /** 获取当前用户信息 */
  getCurrentUser: async (): Promise<User | null> => {
    const stored = await getStoredUser();
    if (!stored) return null;

    try {
      const response = await apiClient.get<ApiResponse<User>>(`/users/${stored.id}`);
      if (response.data) {
        await storeUser(response.data);
        return response.data;
      }
      return stored;
    } catch {
      return stored;
    }
  },

  /** 获取用户信息 */
  getUser: (userId: number): Promise<ApiResponse<User>> => {
    return apiClient.get<ApiResponse<User>>(`/users/${userId}`);
  },

  /** 更新用户信息 */
  updateUser: (userId: number, data: UpdateUserRequest): Promise<ApiResponse<void>> => {
    return apiClient.put<ApiResponse<void>>(`/users/${userId}`, data);
  },

  /** 修改密码 */
  changePassword: (userId: number, data: ChangePasswordRequest): Promise<ApiResponse<void>> => {
    return apiClient.put<ApiResponse<void>>(`/users/${userId}/password`, data);
  },

  /** 退出登录 */
  logout: async (): Promise<void> => {
    await clearAuth();
  },

  /** 注销账号（软删除） */
  deactivateAccount: (userId: number): Promise<ApiResponse<void>> => {
    return apiClient.delete<ApiResponse<void>>(`/users/${userId}`);
  },

  /** 检查是否已登录 */
  isLoggedIn: async (): Promise<boolean> => {
    const token = await getStoredToken();
    return !!token;
  },
};

// 获取本机登录过的所有账号记录
export async function getAccountRecords(): Promise<AccountRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to read account records:', error);
    return [];
  }
}

// 记录一次成功的登录到本机账号列表中（重复 username 会刷新）
export async function recordAccountLogin(
  user: User,
  extras?: {
    childName?: string;
    childBirthday?: string;
    deviceName?: string;
    deviceId?: string;
    habitCount?: number;
    totalPoints?: number;
  },
): Promise<void> {
  try {
    const list = await getAccountRecords();
    const now = new Date().toISOString();
    const idx = list.findIndex((a) => a.username === user.username);
    const record: AccountRecord = {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      avatar: user.avatar,
      lastLoginAt: now,
      // 任务规范：附加孩子/设备/习惯摘要
      childName: extras?.childName,
      childBirthday: extras?.childBirthday,
      deviceName: extras?.deviceName,
      deviceId: extras?.deviceId,
      habitCount: extras?.habitCount,
      totalPoints: extras?.totalPoints,
    };
    if (idx >= 0) {
      // 保留旧值如果新值为 undefined（避免覆盖之前已记录的信息）
      const prev = list[idx];
      list[idx] = {
        ...prev,
        ...record,
        childName: record.childName ?? prev.childName,
        childBirthday: record.childBirthday ?? prev.childBirthday,
        deviceName: record.deviceName ?? prev.deviceName,
        deviceId: record.deviceId ?? prev.deviceId,
        habitCount: record.habitCount ?? prev.habitCount,
        totalPoints: record.totalPoints ?? prev.totalPoints,
      };
    } else {
      list.unshift(record);
    }
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
    await AsyncStorage.setItem(ACTIVE_USERNAME_KEY, user.username);
  } catch (error) {
    console.error('Failed to record account login:', error);
  }
}

// 从本机账号列表中移除某个账号
export async function removeAccountRecord(username: string): Promise<AccountRecord[]> {
  try {
    const list = await getAccountRecords();
    const next = list.filter((a) => a.username !== username);
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  } catch (error) {
    console.error('Failed to remove account record:', error);
    return [];
  }
}

// 获取当前激活的账号（用于在 AccountSwitch 页高亮"当前登录"标识）
export async function getActiveUsername(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(ACTIVE_USERNAME_KEY);
  } catch {
    return null;
  }
}
