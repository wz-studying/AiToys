
import { apiClient } from './clientApi';
import { alertApi, type AlertListItem } from './alertApi';
import { deviceApi, type DeviceListItem } from './deviceApi';
import { habitApi, type TodaySummary } from './habitTypes';
import type { ApiListResponse } from '@/types';

// ---------- 类型 ----------
import type { EmotionTag } from './emotionApi';
export type { EmotionTag } from './emotionApi';
export { EMOTION_META } from './emotionApi';

/** 今日统计聚合 */
export interface DailyStats {
  childId: number;
  date: string;            // YYYY-MM-DD
  habitSummary: TodaySummary | null; // 习惯打卡
  todayPoints: number;     // 今日积分
  emotion: {
    tag: EmotionTag;
    note?: string;
    recordedAt: string;
  } | null;
}

/** 设备状态摘要 */
export interface DeviceSummary {
  id: number;
  deviceName: string;
  isOnline: boolean;
  battery?: number;
  modeLabel: string;        // 日间模式 · 习惯教练
}

// ---------- 仪表盘 API ----------
export const dashboardApi = {
  getDailyStats: async (
    childId: number,
    date: string
  ): Promise<DailyStats | null> => {
    try {
      const data = await apiClient.get<DailyStats>(
        '/children/current/daily-stats',
        { childId: String(childId), date }
      );
      return data;
    } catch (e) {
      console.warn(
        '[dashboardApi.getDailyStats]',
        (e as Error)?.message
      );
      return null;
    }
  },

  /** 未读预警数量 */
  getUnreadAlertCount: async (childId: number): Promise<number> => {
    const r = await alertApi.getUnreadCount(childId);
    const data: any = r;
    return Number(data?.count ?? 0);
  },

  /** 获取未读预警列表（用于横幅点进去跳转后展示） */
  getUnreadAlerts: async (childId: number): Promise<AlertListItem[]> => {
    try {
      const r: any = await alertApi.getUnreadAlerts(childId);
      return (r?.list || []) as AlertListItem[];
    } catch {
      return [];
    }
  },

  getActiveDevice: async (childId: number): Promise<DeviceListItem | null> => {
    try {
      // 优先尝试规范要求的 child_id + status 参数
      const r: any = await apiClient.get<ApiListResponse<DeviceListItem>>(
        '/devices',
        { child_id: String(childId), status: 'active' } as any
      );
      const list: DeviceListItem[] = (r?.list as any) || [];
      if (list.length) return list[0];
    } catch {
      // 忽略，回退用现有接口
    }
    try {
      // 回退：直接拿当前用户的设备列表，按 childId 过滤
      const userId = await getUserIdFromStorage();
      if (!userId) return null;
      const r: any = await deviceApi.getUserDevices(userId);
      const list: DeviceListItem[] = (r?.list as any) || [];
      const matched = list.find(
        (d) => Number(d.childId) === Number(childId) && d.status === 1
      );
      return matched || list.find((d) => Number(d.childId) === Number(childId)) || null;
    } catch {
      return null;
    }
  },

  /**
   * 习惯打卡汇总
   * 习惯 API 已有 getTodaySummary；返回包装后的对象
   */
  getHabitSummary: async (childId: number) => {
    return (await habitApi.getTodaySummary(childId)) ?? null;
  },
};

// 给"今日模式"用的常量
export const DEVICE_MODE_LABELS = {
  day: '日间模式',
  night: '夜间模式',
  study: '学习模式',
  play: '陪伴模式',
} as const;

/**
 * 跨平台读取登录用户 id
 * web 用 window.localStorage；RN 走 AsyncStorage
 */
async function getUserIdFromStorage(): Promise<number | null> {
  try {
    let raw: string | null = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      raw = window.localStorage.getItem('@aitoys_user');
    }
    if (!raw) {
      const { default: AsyncStorage } = await import(
        '@react-native-async-storage/async-storage'
      );
      raw = await AsyncStorage.getItem('@aitoys_user');
    }
    if (!raw) return null;
    const u = JSON.parse(raw);
    return u?.id ?? null;
  } catch {
    return null;
  }
}
