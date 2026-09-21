/**
 * 积分服务
 * 提供积分相关的 API 调用封装
 */

import { apiClient } from './clientApi';
import type { ApiResponse, ApiPageResponse } from '@/types';

export interface PointsOverview {
  childId: number;
  totalPoints: number;
  availablePoints: number;
  spentPoints: number;
  earnedPoints: number;
}

export interface PointsTransaction {
  id: number;
  childId: number;
  type: 'TASK_REWARD' | 'ACHIEVEMENT_REWARD' | 'REDEEM' | 'DAILY_BONUS';
  amount: number;
  remark?: string;
  createdAt: string;
}

export interface PointsTrend {
  date: string;
  points: number;
}

const pointsService = {
  /**
   * 获取积分总览
   * 返回孩子的积分总数、可使用积分、已消耗积分、已获得积分
   */
  getPointsOverview: (childId: number) =>
    apiClient.get<ApiResponse<PointsOverview>>(`/children/${childId}/points`),

  /**
   * 获取积分明细列表（分页）
   * @param childId 孩子ID
   * @param page 页码（从1开始）
   * @param size 每页数量
   * @param type 可选，筛选类型：TASK_REWARD | ACHIEVEMENT_REWARD | REDEEM | DAILY_BONUS
   */
  getTransactions: (
    childId: number,
    page: number = 1,
    size: number = 20,
    type?: string
  ) =>
    apiClient.get<ApiPageResponse<PointsTransaction>>(
      `/children/${childId}/points/transactions`,
      { page, pageSize: size, type } as any
    ),

  /**
   * 获取积分趋势（近N天）
   * @param childId 孩子ID
   * @param days 天数，默认7天
   */
  getTrend: (childId: number, days: number = 7) =>
    apiClient.get<ApiResponse<PointsTrend[]>>(
      `/children/${childId}/points/trend`,
      { days } as any
    ),

  /**
   * 兑换奖励（消耗积分）
   * @param childId 孩子ID
   * @param productId 商品ID
   * @param cost 消耗积分数量
   */
  redeem: (childId: number, productId: number, cost: number) =>
    apiClient.post<ApiResponse<{ success: boolean; remainingPoints: number }>>(
      `/children/${childId}/points/redeem`,
      { productId, cost }
    ),
};

export default pointsService;
