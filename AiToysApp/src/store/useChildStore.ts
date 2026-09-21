/**
 * 儿童状态管理
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { childApi, type ChildListItem, type ChildDetail, calculateAge } from '@/api/childApi';
import { getAuthToken } from '@/api/clientApi';

interface Child {
  id: number;
  name: string;
  childName?: string; // 兼容 childName 用法
  avatar?: string;
  age?: number;
  birthDate?: string;
  gender?: number;
}

// ====== 兜底 demo child（无后端 / 未拉取到 children 时使用） ======
const DEMO_CHILD: Child = {
  id: 1,
  name: '小明',
  childName: '小明',
  age: 5,
  birthDate: '2020-04-15',
  gender: 1,
};
const DEMO_CHILD_LIST_ITEM: ChildListItem = {
  id: DEMO_CHILD.id,
  childName: DEMO_CHILD.childName!,
  birthDate: DEMO_CHILD.birthDate,
  gender: DEMO_CHILD.gender,
  avatar: undefined,
  personality: 'gentle',
  status: 1,
  boundDevices: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
} as unknown as ChildListItem;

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
      // 兜底：没拉到任何 child 时，给一个 demo child，
      // 保证「童言无忌」「主动问候」「设备卡」等依赖 childId 的功能可以演示。
      const final = next.length > 0 ? next : [DEMO_CHILD_LIST_ITEM];
      const cur = get().currentChild;
      set({
        children: final,
        isLoading: false,
        currentChild: cur ?? DEMO_CHILD,
      });
    } catch (error: any) {
      // 兜底：API 失败时也用 demo child，保证页面可演示
      const cur = get().currentChild;
      set({
        children: [DEMO_CHILD_LIST_ITEM],
        error: error.message || '获取儿童列表失败',
        isLoading: false,
        currentChild: cur ?? DEMO_CHILD,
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
        // 直接把新建的儿童追加到列表，避免再走一次 fetchChildren（额外一次接口调用）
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
      set({
        currentChild: {
          id: child.id,
          name: child.childName,
          avatar: child.avatar,
          age: child.age || calculateAge(child.birthDate),
          birthDate: child.birthDate,
          gender: child.gender,
        }
      });
    }
  },

  setCurrentChild: (child) => set({ currentChild: child }),

  clearChildren: () =>
    set({ children: [], currentChild: null, error: null, isLoading: false }),

  clearError: () => set({ error: null }),
}));
