/**
 * 坐姿监测状态管理
 */

import { create } from 'zustand';
import type { RealTimePostureState, PostureAlert, PostureReport, PostureHistoryQuery } from '@/types';
import { postureApi } from '@/api';

interface PostureState {
  // 状态
  realTimeStatus: RealTimePostureState | null;
  alerts: PostureAlert[];
  currentReport: PostureReport | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  hasMore: boolean;

  // 操作
  fetchRealTimeStatus: (deviceId: string) => Promise<void>;
  fetchAlerts: (childId: string, page?: number) => Promise<void>;
  fetchReport: (childId: string, date: string) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  setRealTimeStatus: (status: RealTimePostureState | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  realTimeStatus: null,
  alerts: [],
  currentReport: null,
  isLoading: false,
  isSubmitting: false,
  error: null,
  hasMore: false,
};

export const usePostureStore = create<PostureState>((set, get) => ({
  ...initialState,

  fetchRealTimeStatus: async (deviceId: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await postureApi.getRealTimeStatus(deviceId);
      if (res.code === 0) {
        set({ realTimeStatus: res.data, isLoading: false });
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '获取坐姿状态失败', isLoading: false });
    }
  },

  fetchAlerts: async (childId: string, page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const res = await postureApi.getAlerts(childId, page);
      if (res.code === 0) {
        const { alerts } = get();
        set({
          alerts: page === 1 ? res.data.items : [...alerts, ...res.data.items],
          hasMore: res.data.hasMore,
          isLoading: false,
        });
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '获取坐姿提醒失败', isLoading: false });
    }
  },

  fetchReport: async (childId: string, date: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await postureApi.getReport(childId, date);
      if (res.code === 0) {
        set({ currentReport: res.data, isLoading: false });
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '获取坐姿报告失败', isLoading: false });
    }
  },

  resolveAlert: async (alertId: string) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await postureApi.resolveAlert(alertId);
      if (res.code === 0) {
        const { alerts } = get();
        set({
          alerts: alerts.map(a => a.id === alertId ? { ...a, resolvedAt: new Date().toISOString() } : a),
          isSubmitting: false,
        });
      } else {
        set({ error: res.message, isSubmitting: false });
      }
    } catch (error) {
      set({ error: '处理提醒失败', isSubmitting: false });
    }
  },

  setRealTimeStatus: (status) => set({ realTimeStatus: status }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
