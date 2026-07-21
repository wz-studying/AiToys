/**
 * 积分状态管理
 */

import { create } from 'zustand';
import { pointsApi, type PointsAccount, type PointsTransaction } from '@/api/points';

interface PointsState {
  // 状态
  account: PointsAccount | null;
  transactions: PointsTransaction[];
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  hasMore: boolean;

  // 操作
  fetchAccount: (childId: number) => Promise<void>;
  fetchTransactions: (childId: number) => Promise<void>;
  addPoints: (childId: number, amount: number, remark?: string) => Promise<boolean>;
  usePoints: (childId: number, amount: number, remark?: string) => Promise<boolean>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  account: null,
  transactions: [],
  isLoading: false,
  isSubmitting: false,
  error: null,
  hasMore: false,
};

export const usePointsStore = create<PointsState>((set, get) => ({
  ...initialState,

  fetchAccount: async (childId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await pointsApi.getPoints(childId);
      set({
        account: res.data || null,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || '获取积分账户失败',
        isLoading: false
      });
    }
  },

  fetchTransactions: async (childId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await pointsApi.getTransactions(childId);
      set({
        transactions: res.data?.items || [],
        hasMore: res.data?.hasMore || false,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || '获取积分记录失败',
        isLoading: false
      });
    }
  },

  addPoints: async (childId, amount, remark) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await pointsApi.addPoints(childId, amount, remark);
      set({
        account: res.data || null,
        isSubmitting: false
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '增加积分失败',
        isSubmitting: false
      });
      return false;
    }
  },

  usePoints: async (childId, amount, remark) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await pointsApi.usePoints(childId, amount, remark);
      set({
        account: res.data || null,
        isSubmitting: false
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '使用积分失败',
        isSubmitting: false
      });
      return false;
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
