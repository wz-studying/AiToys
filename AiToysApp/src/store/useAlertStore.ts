/**
 * 预警通知状态管理
 */

import { create } from 'zustand';
import { alertApi } from '@/api/alert';
import type { AlertListItem } from '@/api/alert';

interface AlertStoreState {
  alerts: AlertListItem[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  fetchAlerts: (childId?: number) => Promise<void>;
  markAsRead: (alertId: number) => Promise<void>;
  markAsHandled: (alertId: number) => Promise<void>;
  deleteAlert: (alertId: number) => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  alerts: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
};

export const useAlertStore = create<AlertStoreState>((set, get) => ({
  ...initialState,

  fetchAlerts: async (childId?: number) => {
    set({ isLoading: true, error: null });
    try {
      let alerts: AlertListItem[] = [];
      if (childId) {
        const res = await alertApi.getChildAlerts(childId);
        // apiClient 返回的是 data 字段
        alerts = (res as any)?.data?.list || (res as any)?.data || (res as any) || [];
      } else {
        const res = await alertApi.getAlerts();
        alerts = (res as any)?.data?.list || (res as any)?.data || (res as any) || [];
      }
      const unreadCount = alerts.filter(a => !a.isRead).length;
      set({ alerts, unreadCount, isLoading: false });
    } catch (e: any) {
      set({ error: e?.message || '获取预警失败', isLoading: false });
    }
  },

  markAsRead: async (alertId: number) => {
    try {
      await alertApi.markAsRead(alertId);
      const alerts = get().alerts.map(a =>
        a.id === alertId ? { ...a, isRead: true } : a
      );
      const unreadCount = alerts.filter(a => !a.isRead).length;
      set({ alerts, unreadCount });
    } catch (e: any) {
      set({ error: e?.message || '标记已读失败' });
    }
  },

  markAsHandled: async (alertId: number) => {
    try {
      await alertApi.markAsHandled(alertId);
      const alerts = get().alerts.map(a =>
        a.id === alertId ? { ...a, isHandled: true } : a
      );
      set({ alerts });
    } catch (e: any) {
      set({ error: e?.message || '标记已处理失败' });
    }
  },

  deleteAlert: async (alertId: number) => {
    try {
      await alertApi.deleteAlert(alertId);
      const alerts = get().alerts.filter(a => a.id !== alertId);
      const unreadCount = alerts.filter(a => !a.isRead).length;
      set({ alerts, unreadCount });
    } catch (e: any) {
      set({ error: e?.message || '删除预警失败' });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
