/**
 * 全局 Toast Store
 *
 * 用法：
 *   import { toast } from '@/store/useToastStore';
 *   toast.success('登录成功');
 *   toast.error('操作失败', '网络异常');
 *   toast.warning('即将超时');
 *   toast.info('正在同步');
 *   toast.checkin('太棒了！今天又完成一项任务', 10);  // 打卡专用，4s
 */

import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  description?: string;
  /** 显示时长 (ms)，默认 3000 */
  duration?: number;
  /** 打卡奖励积分（仅 checkin 类型显示 ⭐+N） */
  points?: number;
}

interface ToastState {
  toasts: ToastItem[];
  show: (toast: Omit<ToastItem, 'id'>) => number;
  hide: (id: number) => void;
  clear: () => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],

  show: (toast) => {
    const id = nextId++;
    const item: ToastItem = {
      id,
      duration: toast.duration ?? 3000,
      ...toast,
    };
    set({ toasts: [...get().toasts, item] });

    if (item.duration && item.duration > 0) {
      setTimeout(() => get().hide(id), item.duration);
    }
    return id;
  },

  hide: (id) => {
    set({ toasts: get().toasts.filter(t => t.id !== id) });
  },

  clear: () => set({ toasts: [] }),
}));

/**
 * 便捷 API
 */
export const toast = {
  success: (title: string, description?: string, duration?: number) =>
    useToastStore.getState().show({ type: 'success', title, description, duration }),

  error: (title: string, description?: string, duration?: number) =>
    useToastStore.getState().show({ type: 'error', title, description, duration }),

  warning: (title: string, description?: string, duration?: number) =>
    useToastStore.getState().show({ type: 'warning', title, description, duration }),

  info: (title: string, description?: string, duration?: number) =>
    useToastStore.getState().show({ type: 'info', title, description, duration }),

  /** 打卡专用：4s 显示 + ⭐ 积分徽章 */
  checkin: (title: string, points: number) =>
    useToastStore
      .getState()
      .show({ type: 'success', title, points, duration: 4000 }),

  hide: (id: number) => useToastStore.getState().hide(id),
  clear: () => useToastStore.getState().clear(),
};
