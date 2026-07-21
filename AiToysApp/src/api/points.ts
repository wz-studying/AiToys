/**
 * 积分相关API接口
 */

import { apiClient } from './client';
import type {
  ApiResponse,
  ApiPageResponse,
} from '@/types';

// 积分变动类型
export type PointsType = 'TASK_REWARD' | 'REDEEM' | 'ADMIN_ADJUST';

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
  switch (type) {
    case 'TASK_REWARD': return '任务奖励';
    case 'REDEEM': return '积分兑换';
    case 'ADMIN_ADJUST': return '手动调整';
    default: return '其他';
  }
}

// 获取积分类型图标
export function getPointsTypeIcon(type: PointsType): string {
  switch (type) {
    case 'TASK_REWARD': return '🎁';
    case 'REDEEM': return '🎯';
    case 'ADMIN_ADJUST': return '⚙️';
    default: return '💰';
  }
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
    apiClient.get<ApiResponse<PointsAccount>>(`/points/child/${childId}`),

  /** 增加积分 */
  addPoints: (childId: number, amount: number, remark?: string) =>
    apiClient.post<ApiResponse<PointsAccount>>('/points/add', { childId, amount, remark }),

  /** 使用积分 */
  usePoints: (childId: number, amount: number, remark?: string) =>
    apiClient.post<ApiResponse<PointsAccount>>('/points/use', { childId, amount, remark }),

  /** 获取积分流水 */
  getTransactions: (childId: number, page = 1, pageSize = 20) =>
    apiClient.get<ApiPageResponse<PointsTransaction>>(
      `/points/child/${childId}/transactions`,
      { page, pageSize }
    ),
};
