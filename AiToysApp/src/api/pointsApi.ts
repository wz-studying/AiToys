/**
 * 积分相关API接口
 */

import { apiClient } from './clientApi';
import { pointsType } from '@/styles/decorTokens';
import type {
  ApiResponse,
  ApiPageResponse,
} from '@/types';

// 积分类型配置，颜色取自 decorTokens.pointsType
export const POINTS_TYPE_CONFIG = {
  TASK_REWARD: { label: '任务奖励', color: pointsType.earn.text, icon: '🎯' },
  ACHIEVEMENT_BONUS: { label: '勋章奖励', color: pointsType.bonus.text, icon: '🏅' },
  REDEEM: { label: '积分兑换', color: pointsType.redeem.text, icon: '🎁' },
  ADMIN_ADJUST: { label: '系统调整', color: pointsType.adjust.text, icon: '📝' },
} as const;

export type PointsType = keyof typeof POINTS_TYPE_CONFIG;

// 积分账户响应
export interface PointsAccount {
  childId: number;
  childName?: string;
  totalPoints: number;
  usedPoints: number;
  availablePoints: number; // 计算得出: totalPoints - usedPoints
  createdAt: string;
  updatedAt: string;
}

// 积分变动记录
export interface PointsTransaction {
  id: number;
  childId: number;
  amount: number;
  type: PointsType;
  remark?: string;
  createdAt: string;
}

// 获取积分类型标签
export function getPointsTypeLabel(type: PointsType): string {
  return POINTS_TYPE_CONFIG[type]?.label || '其他';
}

// 获取积分类型图标
export function getPointsTypeIcon(type: PointsType): string {
  return POINTS_TYPE_CONFIG[type]?.icon || '💰';
}

// 格式化积分显示
export function formatPoints(points: number): string {
  if (points >= 10000) {
    return `${(points / 10000).toFixed(1)}万`;
  }
  return points.toLocaleString();
}

export const pointsApi = {
  /** 获取儿童积分 */
  getPoints: (childId: number) =>
    apiClient.get<ApiResponse<PointsAccount>>(`/children/${childId}/points`),

  /** 增加积分 */
  addPoints: (childId: number, amount: number, remark?: string) =>
    apiClient.post<ApiResponse<PointsAccount>>('/points/add', { childId, amount, remark }),

  /** 使用积分 */
  usePoints: (childId: number, amount: number, remark?: string) =>
    apiClient.post<ApiResponse<PointsAccount>>('/points/use', { childId, amount, remark }),

  /** 获取积分流水 */
  getTransactions: (childId: number, page = 1, pageSize = 20) =>
    apiClient.get<ApiPageResponse<PointsTransaction>>(
      `/children/${childId}/points/transactions`,
      { page, pageSize }
    ),

  /** 获取本周积分（按周聚合） */
  getWeeklyPoints: async (childId: number, weekStart: string): Promise<number> => {
    try {
      const res = await apiClient.get<ApiPageResponse<PointsTransaction>>(
        `/children/${childId}/points/transactions`,
        { page: 1, pageSize: 100 }
      );
      const transactions = res.data?.items || [];

      // 解析本周时间范围
      const startDate = new Date(weekStart);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 7);

      // 筛选本周收入积分
      const weeklyIncome = transactions
        .filter(t => {
          const createdAt = new Date(t.createdAt);
          return createdAt >= startDate && createdAt < endDate && t.amount > 0;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      return weeklyIncome;
    } catch {
      return 0;
    }
  },

  /** 获取今日积分 */
  getTodayPoints: async (childId: number): Promise<number> => {
    try {
      const res = await apiClient.get<ApiPageResponse<PointsTransaction>>(
        `/children/${childId}/points/transactions`,
        { page: 1, pageSize: 50 }
      );
      const transactions = res.data?.items || [];

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayIncome = transactions
        .filter(t => {
          const createdAt = new Date(t.createdAt);
          return createdAt >= today && t.amount > 0;
        })
        .reduce((sum, t) => sum + t.amount, 0);

      return todayIncome;
    } catch {
      return 0;
    }
  },
};
