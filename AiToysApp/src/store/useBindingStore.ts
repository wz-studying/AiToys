/**
 * 绑定引导状态管理
 * 用于判断用户是否跳过首次设备绑定
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const STORAGE_KEY = '@aitoys_skipped_binding';

interface BindingState {
  skippedBinding: boolean;
  setSkippedBinding: (v: boolean) => Promise<void>;
  loadSkippedBinding: () => Promise<void>;
}

export const useBindingStore = create<BindingState>()((set) => ({
  skippedBinding: false,

  setSkippedBinding: async (v: boolean) => {
    try {
      if (v) {
        await AsyncStorage.setItem(STORAGE_KEY, '1');
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
      set({ skippedBinding: v });
    } catch (_) {}
  },

  loadSkippedBinding: async () => {
    try {
      const val = await AsyncStorage.getItem(STORAGE_KEY);
      set({ skippedBinding: val === '1' });
    } catch (_) {}
  },
}));
