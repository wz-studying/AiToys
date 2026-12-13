/**
 * 预警通知相关API接口
 */

import { apiClient } from './clientApi';
import { noticeLevel } from '@/styles/decorTokens';
import type {
  ApiResponse,
  ApiListResponse,
  ApiPageResponse,
} from '@/types';

// 预警类型
export type AlertType =
  | 'POSTURE_WARNING'
  | 'LONG_SESSION'
  | 'HABIT_MISSING'
  | 'DEVICE_OFFLINE'
  | 'ABNORMAL_BEHAVIOR'
  | 'EMOTIONAL_CHANGE'
  | 'HEALTH_REMIND';

// 预警级别
export type AlertLevel = 1 | 2 | 3; // 1-提示 2-警告 3-严重

// 预警列表项响应
export interface AlertListItem {
  id: number;
  childId: number;
  deviceId: number;
  childName?: string;
  alertType: AlertType;
  alertLevel: AlertLevel;
  alertTitle: string;
  alertContent: string;
  isRead: boolean;
  readAt?: string;
  isHandled: boolean;
  handledAt?: string;
  handleRemark?: string;
  createdAt: string;
}

// 创建预警请求
export interface CreateAlertRequest {
  childId: number;
  deviceId: number;
  alertType: AlertType;
  alertLevel: AlertLevel;
  alertTitle: string;
  alertContent: string;
}

// 获取预警类型标签
export function getAlertTypeLabel(type: AlertType): string {
  switch (type) {
    case 'POSTURE_WARNING': return '坐姿预警';
    case 'LONG_SESSION': return '超时提醒';
    case 'HABIT_MISSING': return '习惯缺失';
    case 'DEVICE_OFFLINE': return '设备离线';
    case 'ABNORMAL_BEHAVIOR': return '异常行为';
    case 'EMOTIONAL_CHANGE': return '情绪变化';
    case 'HEALTH_REMIND': return '健康提醒';
    default: return '其他';
  }
}

// 获取预警类型图标
export function getAlertTypeIcon(type: AlertType): string {
  switch (type) {
    case 'POSTURE_WARNING': return '👀';
    case 'LONG_SESSION': return '⏰';
    case 'HABIT_MISSING': return '📋';
    case 'DEVICE_OFFLINE': return '📴';
    case 'ABNORMAL_BEHAVIOR': return '⚠️';
    case 'EMOTIONAL_CHANGE': return '😢';
    case 'HEALTH_REMIND': return '🏥';
    default: return '🔔';
  }
}

// 获取预警级别标签
export function getAlertLevelLabel(level: AlertLevel): string {
  switch (level) {
    case 1: return '提示';
    case 2: return '警告';
    case 3: return '严重';
    default: return '未知';
  }
}

// 获取预警级别颜色；未知级别回落到弱化文字色，由调用方决定具体语义
export function getAlertLevelColor(level: AlertLevel): string {
  switch (level) {
    case 1: return noticeLevel.info;
    case 2: return noticeLevel.warning;
    case 3: return noticeLevel.urgent;
    default: return noticeLevel.info;
  }
}

export const alertApi = {
  /** 创建预警 */
  createAlert: (data: CreateAlertRequest) =>
    apiClient.post<ApiResponse<AlertListItem>>('/alerts', data),

  /** 获取预警详情 */
  getAlert: (alertId: number) =>
    apiClient.get<ApiResponse<AlertListItem>>(`/alerts/${alertId}`),

  /** 更新预警 */
  updateAlert: (alertId: number, data: Partial<CreateAlertRequest>) =>
    apiClient.put<ApiResponse<void>>(`/alerts/${alertId}`, data),

  /** 标记已读 */
  markAsRead: (alertId: number) =>
    apiClient.post<ApiResponse<void>>(`/alerts/${alertId}/read`),

  /** 标记已处理 */
  markAsHandled: (alertId: number) =>
    apiClient.post<ApiResponse<void>>(`/alerts/${alertId}/handle`),

  /** 删除预警 */
  deleteAlert: (alertId: number) =>
    apiClient.delete<ApiResponse<void>>(`/alerts/${alertId}`),

  /** 获取预警列表 */
  getAlerts: (params?: { childId?: number; isRead?: boolean; isHandled?: boolean }) =>
    apiClient.get<ApiListResponse<AlertListItem>>('/alerts', params as Record<string, string | number>),

  /** 获取儿童的预警列表 */
  getChildAlerts: (childId: number) =>
    apiClient.get<ApiListResponse<AlertListItem>>(`/alerts/child/${childId}`),

  /** 获取儿童未读预警 */
  getUnreadAlerts: (childId: number) =>
    apiClient.get<ApiListResponse<AlertListItem>>(`/alerts/child/${childId}/unread`),

  /** 获取儿童未读预警数量 */
  getUnreadCount: (childId: number) =>
    apiClient.get<ApiResponse<{ count: number }>>(`/alerts/child/${childId}/unread/count`),
};
