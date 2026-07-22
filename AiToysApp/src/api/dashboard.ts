/**
 * 首页仪表盘数据聚合 API
 *
 * 设计要点：
 *  1. /api/children/current/daily-stats 后端可能尚未实现，这里走约定式端点，
 *     并在 catch 时降级返回 null，调用方按"无数据"处理
 *  2. 整合 alertApi / deviceApi / habitApi 已有的接口
 *  3. emotion API 暂时未建，前端在调用处直接给默认"暂无记录"
 */

import { apiClient } from './client';
import { alertApi, type AlertListItem } from './alert';
import { deviceApi, type DeviceListItem } from './device';
import { habitApi, type TodaySummary } from './habit';
import type { ApiResponse, ApiListResponse } from '@/types';

// ---------- 类型 ----------
export type EmotionTag =
  | 'happy'
  | 'calm'
  | 'sad'
  | 'angry'
  | 'scared'
  | 'excited'
  | 'tired';

export const EMOTION_META: Record<
  EmotionTag,
  { label: string; emoji: string; color: string }
> = {
  happy: { label: '开心', emoji: '😊', color: '#FFD93D' },
  calm: { label: '平静', emoji: '😐', color: '#74B9FF' },
  sad: { label: '难过', emoji: '😢', color: '#A29BFE' },
  angry: { label: '生气', emoji: '😡', color: '#FF7675' },
  scared: { label: '害怕', emoji: '😨', color: '#B2BEC3' },
  excited: { label: '兴奋', emoji: '🤩', color: '#FF9F43' },
  tired: { label: '疲惫', emoji: '😴', color: '#B0BEC5' },
};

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
  /**
   * 获取今日统计数据
   * 后端约定路径：GET /api/v1/children/current/daily-stats?date=YYYY-MM-DD
   * 若后端尚未提供，本函数返回 null（UI 走空态）
   */
  getDailyStats: async (
    childId: number,
    date: string
  ): Promise<DailyStats | null> => {
    try {
      return await apiClient.get<DailyStats | null>(
        '/children/current/daily-stats',
        { childId: String(childId), date }
      );
    } catch (e) {
      console.warn(
        '[dashboardApi.getDailyStats] 接口暂未实现，降级为空态',
        (e as Error)?.message
      );
      return null;
    }
  },

  /** 未读预警数量 */
  getUnreadAlertCount: async (childId: number): Promise<number> => {
    try {
      const r = await alertApi.getUnreadCount(childId);
      const data: any = (r as any)?.data ?? r;
      return Number(data?.count ?? 0);
    } catch {
      return 0;
    }
  },

  /** 获取未读预警列表（用于横幅点进去跳转后展示） */
  getUnreadAlerts: async (childId: number): Promise<AlertListItem[]> => {
    try {
      const r: any = await alertApi.getUnreadAlerts(childId);
      return (r?.list || r?.data?.list || []) as AlertListItem[];
    } catch {
      return [];
    }
  },

  /**
   * 获取当前孩子绑定的激活设备（取第一个）
   * 后端约定路径：GET /api/v1/devices?child_id={id}&status=active
   * 现有 deviceApi.getDevices 不带参，我们用通用 get 直接打
   */
  getActiveDevice: async (childId: number): Promise<DeviceListItem | null> => {
    try {
      // 优先尝试规范要求的 child_id + status 参数
      const r: any = await apiClient.get<ApiListResponse<DeviceListItem>>(
        '/devices',
        { child_id: String(childId), status: 'active' } as any
      );
      const list: DeviceListItem[] =
        (r?.list as any) || (r?.data?.list as any) || [];
      if (list.length) return list[0];
    } catch {
      // 忽略，回退用现有接口
    }
    try {
      // 回退：直接拿当前用户的设备列表，按 childId 过滤
      const userId = await getUserIdFromStorage();
      if (!userId) return null;
      const r: any = await deviceApi.getUserDevices(userId);
      const list: DeviceListItem[] =
        (r?.list as any) || (r?.data?.list as any) || [];
      const matched = list.find(
        (d) => Number(d.childId) === Number(childId) && d.status === 1
      );
      return matched || list.find((d) => Number(d.childId) === Number(childId)) || null;
    } catch {
      return null;
    }
  },

  /**
   * 习惯打卡汇总（带 fallback）
   * 习惯 API 已有 getTodaySummary；返回包装后的对象
   */
  getHabitSummary: async (childId: number) => {
    try {
      const r: any = await habitApi.getTodaySummary(childId);
      return (r?.data as TodaySummary) || (r as TodaySummary) || null;
    } catch {
      return null;
    }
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
