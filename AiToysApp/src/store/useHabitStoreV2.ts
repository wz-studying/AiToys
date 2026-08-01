/**
 * 习惯状态管理 - 简化版（含模拟数据）
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Habit, HabitState } from '@/types/state.types';

// 模拟数据
const mockHabits: Habit[] = [
  {
    id: '1',
    name: '起床打卡',
    icon: '🛏️',
    frequency: 'daily',
    time: '07:30',
    streak: 3,
    progress: 1,
    status: 'active',
    totalDays: 30,
    completedDays: 18,
    createdAt: '2026-07-01',
  },
  {
    id: '2',
    name: '刷牙清洁',
    icon: '🪥',
    frequency: 'daily',
    time: '07:45',
    streak: 2,
    progress: 1,
    status: 'active',
    totalDays: 30,
    completedDays: 15,
    createdAt: '2026-07-01',
  },
  {
    id: '3',
    name: '阅读时间',
    icon: '📚',
    frequency: 'daily',
    time: '20:00',
    streak: 5,
    progress: 0.6,
    status: 'active',
    totalDays: 30,
    completedDays: 18,
    createdAt: '2026-07-01',
  },
  {
    id: '4',
    name: '整理玩具',
    icon: '🧸',
    frequency: 'daily',
    time: '19:30',
    streak: 0,
    progress: 0.3,
    status: 'active',
    totalDays: 30,
    completedDays: 9,
    createdAt: '2026-07-01',
  },
  {
    id: '5',
    name: '睡前故事',
    icon: '📖',
    frequency: 'daily',
    time: '21:00',
    streak: 7,
    progress: 1,
    status: 'active',
    totalDays: 30,
    completedDays: 25,
    createdAt: '2026-07-01',
  },
];

// 计算今日完成情况
function calculateTodayProgress(habits: Habit[]) {
  const completed = habits.filter(h => h.progress === 1).length;
  const total = habits.length;
  return { completed, total };
}

export const useHabitStore = create<HabitState>()(
  persist(
    (set, get) => ({
      habits: mockHabits,
      todayCompleted: mockHabits.filter(h => h.progress === 1).length,
      todayTotal: mockHabits.length,

      addHabit: (habitData) => {
        const newHabit: Habit = {
          ...habitData,
          id: Date.now().toString(),
          createdAt: new Date().toISOString().split('T')[0],
        };
        
        const habits = [...get().habits, newHabit];
        const progress = calculateTodayProgress(habits);
        
        set({ habits, ...progress });
      },

      toggleHabit: (habitId: string) => {
        const habits = get().habits.map(h => {
          if (h.id === habitId) {
            return { ...h, progress: h.progress === 1 ? 0 : 1 };
          }
          return h;
        });
        const progress = calculateTodayProgress(habits);
        
        set({ habits, ...progress });
      },

      getTodayProgress: () => {
        const { habits } = get();
        return calculateTodayProgress(habits);
      },

      getMonthlyStats: () => {
        const { habits } = get();
        return {
          totalDays: habits.reduce((sum, h) => sum + h.totalDays, 0),
          completedDays: habits.reduce((sum, h) => sum + h.completedDays, 0),
        };
      },

      getHabitById: (id: string) => {
        return get().habits.find(h => h.id === id);
      },
    }),
    {
      name: 'habit-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
