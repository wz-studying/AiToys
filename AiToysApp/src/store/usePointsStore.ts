/**
 * 积分状态管理
 */

import { create } from 'zustand';
import { pointsApi, type PointsAccount, type PointsTransaction } from '@/api/pointsApi';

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
  addPoints: (childId: number, amount: number, remark?: string) => Promise<number>;
  /**
   * 追加一条本地积分流水记录（用于"今日打卡加分"后立刻在积分页明细里看到）
   * 流水 ID 用 -Date.now() - i 形式（负数）以避免与远端真实 ID 冲突
   */
  addLocalTransaction: (tx: Omit<PointsTransaction, 'id' | 'createdAt'> & { createdAt?: string }) => void;
  usePoints: (childId: number, amount: number, remark?: string) => Promise<boolean>;
  /** 强制用给定账户覆盖本地（积分页拉数据后调用） */
  syncAccount: (account: PointsAccount | null) => void;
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

export const usePointsStore = create<PointsState>()((set, get) => ({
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
    if (amount <= 0) return 0;
    set({ isSubmitting: true, error: null });
    try {
      const res = await pointsApi.addPoints(childId, amount, remark);
      set((state) => {
        const returned = (res as any)?.data;
        if (returned && typeof returned === 'object' && 'totalPoints' in returned) {
          return {
            account: {
              ...state.account,
              childId,
              totalPoints: Number(returned.totalPoints ?? state.account?.totalPoints ?? amount),
              usedPoints: Number(returned.usedPoints ?? state.account?.usedPoints ?? 0),
              availablePoints: Number(
                returned.availablePoints ??
                  state.account?.availablePoints ??
                  amount,
              ),
              updatedAt: new Date().toISOString(),
            } as PointsAccount,
            isSubmitting: false,
          };
        }
        // 兜底：本地累加（与失败路径一致）
        const prev = state.account;
        if (prev && prev.childId === childId) {
          return {
            account: {
              ...prev,
              totalPoints: (prev.totalPoints ?? 0) + amount,
              availablePoints: (prev.availablePoints ?? 0) + amount,
              updatedAt: new Date().toISOString(),
            },
            isSubmitting: false,
          };
        }
        return {
          account: {
            childId,
            childName: undefined,
            totalPoints: amount,
            usedPoints: 0,
            availablePoints: amount,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          isSubmitting: false,
        };
      });
      return amount;
    } catch {
      set((state) => {
        const prev = state.account;
        // 仅有"同孩子"账户时叠加；否则用这次的值初始化
        if (prev && prev.childId === childId) {
          const totalPoints = (prev.totalPoints ?? 0) + amount;
          const availablePoints = (prev.availablePoints ?? 0) + amount;
          return {
            account: {
              ...prev,
              totalPoints,
              availablePoints,
              // usedPoints 不变
            },
            isSubmitting: false,
          };
        }
        return {
          account: {
            childId,
            childName: undefined,
            totalPoints: amount,
            usedPoints: 0,
            availablePoints: amount,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          isSubmitting: false,
        };
      });
      return amount;
    }
  },

  usePoints: async (childId, amount, remark) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await pointsApi.usePoints(childId, amount, remark);
      set((state) => {
        // 后端 UsePoints 同样只返回 success 不返回账户，避免清空 store
        const returned = (res as any)?.data;
        if (returned && typeof returned === 'object' && 'totalPoints' in returned) {
          return {
            account: {
              ...state.account,
              childId,
              totalPoints: Number(returned.totalPoints ?? state.account?.totalPoints ?? 0),
              usedPoints: Number(returned.usedPoints ?? state.account?.usedPoints ?? 0),
              availablePoints: Number(
                returned.availablePoints ??
                  Math.max(
                    0,
                    (state.account?.availablePoints ?? 0) - amount,
                  ),
              ),
              updatedAt: new Date().toISOString(),
            } as PointsAccount,
            isSubmitting: false,
          };
        }
        // 兜底：本地扣减（不覆盖 store）
        const prev = state.account;
        if (prev && prev.childId === childId) {
          return {
            account: {
              ...prev,
              totalPoints: Math.max(0, (prev.totalPoints ?? 0) - amount),
              usedPoints: (prev.usedPoints ?? 0) + amount,
              availablePoints: Math.max(
                0,
                (prev.availablePoints ?? 0) - amount,
              ),
              updatedAt: new Date().toISOString(),
            },
            isSubmitting: false,
          };
        }
        return { isSubmitting: false };
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '使用积分失败',
        isSubmitting: false,
      });
      return false;
    }
  },

  addLocalTransaction: (tx) => {
    const id = -Date.now() - Math.floor(Math.random() * 1000);
    const next: PointsTransaction = {
      id,
      childId: tx.childId,
      amount: tx.amount,
      type: tx.type,
      remark: tx.remark,
      createdAt: tx.createdAt ?? new Date().toISOString(),
    };
    set((state) => ({
      transactions: [next, ...state.transactions],
    }));
  },

  syncAccount: (account) => set({ account }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
