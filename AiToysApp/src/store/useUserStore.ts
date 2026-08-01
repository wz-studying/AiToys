/**
 * 用户状态管理 - 孩子信息
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserState } from '@/types/state.types';

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      childName: '小明',
      childBirthday: '2020-07-01',

      setChildInfo: (name: string, birthday: string) => {
        set({ childName: name, childBirthday: birthday });
      },

      getGrowthDays: () => {
        const birthday = get().childBirthday;
        if (!birthday) return 0;
        
        const birthDate = new Date(birthday);
        const today = new Date();
        
        // 计算天数差异
        const diffTime = today.getTime() - birthDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        return Math.max(0, diffDays);
      },
    }),
    {
      name: 'user-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
