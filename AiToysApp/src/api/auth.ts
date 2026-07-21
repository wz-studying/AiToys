/**
 * 认证相关API接口
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, setAuthToken, getAuthToken } from './client';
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

  /** 检查是否已登录 */
  isLoggedIn: async (): Promise<boolean> => {
    const token = await getStoredToken();
    return !!token;
  },
};
