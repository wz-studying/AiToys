/**
 * 儿童状态管理
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { childApi, type ChildListItem, type ChildDetail, calculateAge } from '@/api/childApi';
import { getAuthToken } from '@/api/clientApi';
import { onSessionReset } from './sessionReset';

interface Child {
  id: number;
  name: string;
  childName?: string; // 兼容 childName 用法
  avatar?: string;
  age?: number;
  birthDate?: string;
  gender?: number;
}

// 列表项转当前儿童视图。
function toChild(item: ChildListItem): Child {
  return {
    id: item.id,
    name: item.childName,
    childName: item.childName,
    avatar: item.avatar,
    age: item.age || calculateAge(item.birthDate),
    birthDate: item.birthDate,
    gender: item.gender,
  };
}

interface ChildState {  // 状态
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
  clearChildren: () => void;
}

export const useChildStore = create<ChildState>()((set, get) => ({
  children: [],
  currentChild: null,
  isLoading: false,
  error: null,

  fetchChildren: async () => {
    set({ isLoading: true, error: null });
    try {
      const userStr = await AsyncStorage.getItem('@aitoys_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const list = await childApi.getChildren(user?.id);
      const next = list || [];
      const cur = get().currentChild;
      set({
        children: next,
        isLoading: false,
        currentChild: cur ?? (next[0] ? toChild(next[0]) : null),
      });
    } catch (error: any) {
      set({
        children: [],
        error: error.message || '获取儿童列表失败',
        isLoading: false,
      });
    }
  },

  fetchChild: async (childId: number) => {
    set({ isLoading: true, error: null });
    try {
      const child = await childApi.getChild(childId);
      set({ isLoading: false });
      return child;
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
      const userStr = await AsyncStorage.getItem('@aitoys_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const child = await childApi.createChild({ ...data, userId: user?.id });
      if (child) {
        set((state) => ({
          children: [
            {
              id: child.id,
              childName: child.childName,
              birthDate: child.birthDate,
              gender: child.gender,
              avatar: child.avatar,
              personality: child.personality,
              status: child.status,
              boundDevices: 0,
              createdAt: child.createdAt,
              updatedAt: child.updatedAt,
            },
            ...state.children,
          ],
          isLoading: false,
        }));
        return child;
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
        children: children.filter((c) => c.id !== childId),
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
      set({ currentChild: toChild(child) });
    }
  },

  setCurrentChild: (child) => set({ currentChild: child }),

  clearChildren: () =>
    set({ children: [], currentChild: null, error: null, isLoading: false }),

  clearError: () => set({ error: null }),
}));

// 登录态变化时清空儿童缓存
onSessionReset(() => useChildStore.getState().clearChildren());
