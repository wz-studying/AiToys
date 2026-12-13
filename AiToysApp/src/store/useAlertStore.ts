
import { create } from 'zustand';
import { alertApi } from '@/api/alertApi';
import type { AlertListItem, AlertLevel, AlertType } from '@/api/alertApi';

// ---------- Mock 数据 ----------
const MOCK_ALERTS: AlertListItem[] = [
  {
    id: 7001,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'POSTURE_WARNING',
    alertLevel: 2,
    alertTitle: '不良姿态提醒',
    alertContent: '检测到孩子弯腰驼背已持续 2 分钟，建议提醒孩子保持正确坐姿，保护脊椎健康。',
    isRead: false,
    isHandled: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 7002,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'HABIT_MISSING',
    alertLevel: 1,
    alertTitle: '今日习惯未完成',
    alertContent: '晚上 21:00 了，今日"绘本阅读"任务还没完成哦，记得陪孩子一起完成。',
    isRead: false,
    isHandled: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 7003,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'DEVICE_OFFLINE',
    alertLevel: 3,
    alertTitle: '设备已离线',
    alertContent: '智能玩具已断开蓝牙连接 10 分钟，请检查电量或重新绑定。',
    isRead: false,
    isHandled: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 1.5).toISOString(),
  },
  {
    id: 7004,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'EMOTIONAL_CHANGE',
    alertLevel: 2,
    alertTitle: '情绪波动提醒',
    alertContent: '宝贝今天情绪波动较大，从开心转为难过，建议关注并主动关心。',
    isRead: false,
    isHandled: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: 7005,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'LONG_SESSION',
    alertLevel: 1,
    alertTitle: '使用时长提醒',
    alertContent: '宝贝已连续使用玩具 45 分钟，建议让眼睛休息 10 分钟，保护视力。',
    isRead: true,
    readAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    isHandled: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
  },
  {
    id: 7006,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'ABNORMAL_BEHAVIOR',
    alertLevel: 3,
    alertTitle: '异常内容提问',
    alertContent: '系统检测到宝贝询问不当内容，已自动拦截，请关注宝贝近况。',
    isRead: true,
    readAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    isHandled: true,
    handledAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    handleRemark: '已与宝贝沟通',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: 7007,
    childId: 1,
    deviceId: 1,
    childName: '小宝',
    alertType: 'HEALTH_REMIND',
    alertLevel: 1,
    alertTitle: '健康作息提醒',
    alertContent: '明天是工作日，建议在 21:30 之前提醒宝贝准备睡觉，保证充足睡眠。',
    isRead: true,
    readAt: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
    isHandled: true,
    handledAt: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
  },
];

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
  const list = r?.data?.list ?? r?.data ?? r?.list ?? r;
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
      const remote = normalizeAlerts(res);
      const final = remote.length > 0 ? remote : MOCK_ALERTS;
      const unreadCount = final.filter((a) => !a.isRead).length;
      set({ alerts: final, unreadCount, isLoading: false });
    } catch {
      // 远端请求失败 → 直接给 mock 数据
      const unreadCount = MOCK_ALERTS.filter((a) => !a.isRead).length;
      set({ alerts: MOCK_ALERTS, unreadCount, isLoading: false });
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
