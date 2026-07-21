/**
 * 儿童状态管理
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { childApi, type ChildListItem, type ChildDetail, calculateAge } from '@/api/child';
import { getAuthToken } from '@/api/client';

interface Child {
  id: number;
  name: string;
  avatar?: string;
  age?: number;
}

interface ChildState {
  // 状态
  children: ChildListItem[];
  currentChild: Child | null;
  isLoading: boolean;
  error: string | null;

  // 操作
  fetchChildren: () => Promise<void>;
  fetchChild: (childId: number) => Promise<ChildDetail | null>;
  createChild: (data: Parameters<typeof childApi.createChild>[0]) => Promise<ChildDetail | null>;
  updateChild: (data: Parameters<typeof childApi.updateChild>[0]) => Promise<boolean>;
  deleteChild: (childId: number) => Promise<boolean>;
  selectChild: (childId: number) => Promise<void>;
  setCurrentChild: (child: Child | null) => void;
  clearError: () => void;
}

export const useChildStore = create<ChildState>((set, get) => ({
  children: [],
  currentChild: null,
  isLoading: false,
  error: null,

  fetchChildren: async () => {
    set({ isLoading: true, error: null });
    try {
      // 获取当前登录用户ID
      const userStr = await AsyncStorage.getItem('@aitoys_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const res = await childApi.getChildren(user?.id);
      set({
        children: res.list || [],
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || '获取儿童列表失败',
        isLoading: false
      });
    }
  },

  fetchChild: async (childId: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await childApi.getChild(childId);
      set({ isLoading: false });
      return res.data;
    } catch (error: any) {
      set({
        error: error.message || '获取儿童详情失败',
        isLoading: false
      });
      return null;
    }
  },

  createChild: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await childApi.createChild(data);
      if (res.data) {
        await get().fetchChildren();
        set({ isLoading: false });
        return res.data;
      }
      set({ isLoading: false });
      return null;
    } catch (error: any) {
      set({
        error: error.message || '创建儿童档案失败',
        isLoading: false
      });
      return null;
    }
  },

  updateChild: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await childApi.updateChild(data);
      await get().fetchChildren();
      set({ isLoading: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '更新儿童档案失败',
        isLoading: false
      });
      return false;
    }
  },

  deleteChild: async (childId: number) => {
    set({ isLoading: true, error: null });
    try {
      await childApi.deleteChild(childId);
      const { currentChild, children } = get();
      if (currentChild?.id === childId) {
        set({ currentChild: null });
      }
      set({
        children: children.filter(c => c.id !== childId),
        isLoading: false
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '删除儿童档案失败',
        isLoading: false
      });
      return false;
    }
  },

  selectChild: async (childId: number) => {
    const { children } = get();
    const child = children.find(c => c.id === childId);
    if (child) {
      set({
        currentChild: {
          id: child.id,
          name: child.childName,
          avatar: child.avatar,
          age: child.age || calculateAge(child.birthDate),
        }
      });
    }
  },

  setCurrentChild: (child) => set({ currentChild: child }),

  clearError: () => set({ error: null }),
}));
