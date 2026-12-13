
import { create } from 'zustand';
import { alertApi } from '@/api/alertApi';
import type { AlertListItem, AlertLevel, AlertType } from '@/api/alertApi';


// ---------- 类型 ----------
export interface AlertStoreState {
  alerts: AlertListItem[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  fetchAlerts: (childId?: number) => Promise<void>;
  markAsRead: (alertId: number) => Promise<void>;
  /** 全部标记为已读（本地立即生效，远端逐个同步） */
  markAllRead: () => Promise<void>;
  markAsHandled: (alertId: number) => Promise<void>;
  deleteAlert: (alertId: number) => Promise<void>;
  /**
   * 习惯类预警全部标记为已处理 + 已读
   * （用于今日打卡完成后调用，自动消除 HABIT_MISSING / POSTURE_WARNING 类预警）
   */
  markHabitAlertsResolved: () => Promise<number>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  alerts: [] as AlertListItem[],
  unreadCount: 0,
  isLoading: false,
  error: null as string | null,
};

/** 从 alerts 列表里抽出最新的未读（按 createdAt 倒序） */
function pickLatestUnread(alerts: AlertListItem[]): AlertListItem | null {
  const unread = alerts
    .filter((a) => !a.isRead)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return unread[0] ?? null;
}

/**
 * 把接口响应规范化为 AlertListItem[]
 * 兼容多种后端响应格式：data.list / list / 直接数组
 */
function normalizeAlerts(res: unknown): AlertListItem[] {
  const r: any = res;
  const list = r?.list ?? r?.items ?? r;
  return Array.isArray(list) ? (list as AlertListItem[]) : [];
}

export const useAlertStore = create<AlertStoreState>()((set, get) => ({
  ...initialState,

  fetchAlerts: async (childId?: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = childId
        ? await alertApi.getChildAlerts(childId)
        : await alertApi.getAlerts();
      const alerts = normalizeAlerts(res);
      const unreadCount = alerts.filter((a) => !a.isRead).length;
      set({ alerts, unreadCount, isLoading: false });
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : '获取预警列表失败',
        isLoading: false,
      });
    }
  },

  markAsRead: async (alertId: number) => {
    const alerts = get().alerts.map((a) =>
      a.id === alertId ? { ...a, isRead: true, readAt: new Date().toISOString() } : a,
    );
    const unreadCount = alerts.filter((a) => !a.isRead).length;
    set({ alerts, unreadCount });
    try {
      await alertApi.markAsRead(alertId);
    } catch {
      /* 远端失败不影响本地已生效的 UI */
    }
  },

  markAllRead: async () => {
    const targets = get().alerts.filter((a) => !a.isRead);
    if (targets.length === 0) return;
    const now = new Date().toISOString();
    const alerts = get().alerts.map((a) =>
      a.isRead ? a : { ...a, isRead: true, readAt: now },
    );
    set({ alerts, unreadCount: 0 });
    await Promise.all(
      targets.map(async (t) => {
        try {
          await alertApi.markAsRead(t.id);
        } catch {
          /* ignore */
        }
      }),
    );
  },

  markAsHandled: async (alertId: number) => {    const alerts = get().alerts.map((a) =>
      a.id === alertId
        ? { ...a, isHandled: true, handledAt: new Date().toISOString() }
        : a,
    );
    set({ alerts });
    try {
      await alertApi.markAsHandled(alertId);
    } catch {
      /* ignore */
    }
  },

  deleteAlert: async (alertId: number) => {
    const alerts = get().alerts.filter((a) => a.id !== alertId);
    const unreadCount = alerts.filter((a) => !a.isRead).length;
    set({ alerts, unreadCount });
    try {
      await alertApi.deleteAlert(alertId);
    } catch {
      /* ignore */
    }
  },

  markHabitAlertsResolved: async () => {
    const now = new Date().toISOString();
    const targets = get().alerts.filter(
      (a) =>
        (a.alertType === 'HABIT_MISSING' || a.alertType === 'POSTURE_WARNING') &&
        (!a.isRead || !a.isHandled),
    );
    if (targets.length === 0) return 0;

    const next = get().alerts.map((a) => {
      if (
        (a.alertType === 'HABIT_MISSING' || a.alertType === 'POSTURE_WARNING') &&
        (!a.isRead || !a.isHandled)
      ) {
        return {
          ...a,
          isRead: true,
          readAt: a.readAt ?? now,
          isHandled: true,
          handledAt: a.handledAt ?? now,
        };
      }
      return a;
    });
    const unreadCount = next.filter((a) => !a.isRead).length;
    set({ alerts: next, unreadCount });

    // 异步同步到远端（失败不影响本地状态）
    await Promise.all(
      targets.map(async (t) => {
        try {
          await alertApi.markAsRead(t.id);
        } catch {
          /* ignore */
        }
        try {
          await alertApi.markAsHandled(t.id);
        } catch {
          /* ignore */
        }
      }),
    );
    return targets.length;
  },

  clearError: () => set({ error: null }),
  reset: () => set(initialState),
}));

/**
 * Selector 工具：取最新一条未读（供首页中部 banner / 我的页面菜单 subtitle 共用）
 * 放在 store 文件外暴露，便于 React 组件按需引用而无需订阅整个 alerts 数组。
 */
export function selectLatestUnread(alerts: AlertListItem[]): AlertListItem | null {
  return pickLatestUnread(alerts);
}

// 暴露给 Profile 等需要按级别 / 类型排版的场景使用
export type { AlertLevel, AlertType };
