/**
 * 坐姿监测相关API接口
 */

import { apiClient } from './clientApi';
import type {
  ApiResponse,
  ApiPageResponse,
  PostureData,
  PostureAlert,
  PostureReport,
  PostureHistoryQuery,
  PostureStatsQuery,
  PostureTrendData,
  PostureGoal,
  RealTimePostureState,
} from '@/types';

export const postureApi = {
  /** 获取实时坐姿状态 */
  getRealTimeStatus: (deviceId: string) =>
    apiClient.get<ApiResponse<RealTimePostureState>>(`/posture/realtime/${deviceId}`),

  /** 上报坐姿数据 */
  reportPosture: (deviceId: string, data: Omit<PostureData, 'id' | 'deviceId' | 'childId' | 'timestamp'>) =>
    apiClient.post<ApiResponse<void>>(`/posture/report/${deviceId}`, data),

  /** 获取坐姿历史记录 */
  getHistory: (query: PostureHistoryQuery) =>
    apiClient.get<ApiPageResponse<PostureData>>('/posture/history', query as unknown as Record<string, string | number>),

  /** 获取坐姿报告 */
  getReport: (childId: string, date: string) =>
    apiClient.get<ApiResponse<PostureReport>>(`/posture/report/${childId}`, { date }),

  /** 获取坐姿趋势 */
  getTrend: (query: PostureStatsQuery) =>
    apiClient.get<ApiResponse<PostureTrendData[]>>('/posture/trend', query as unknown as Record<string, string | number>),

  /** 获取坐姿提醒列表 */
  getAlerts: (childId: string, page = 1, pageSize = 20) =>
    apiClient.get<ApiPageResponse<PostureAlert>>(
      `/posture/alerts/${childId}`,
      { page, pageSize }
    ),

  /** 处理坐姿提醒 */
  resolveAlert: (alertId: string) =>
    apiClient.patch<ApiResponse<void>>(`/posture/alerts/${alertId}/resolve`),

  /** 获取坐姿目标设置 */
  getGoal: (childId: string) =>
    apiClient.get<ApiResponse<PostureGoal>>(`/posture/goal/${childId}`),

  /** 设置坐姿目标 */
  setGoal: (data: PostureGoal) =>
    apiClient.put<ApiResponse<PostureGoal>>(`/posture/goal/${data.childId}`, data),
};
