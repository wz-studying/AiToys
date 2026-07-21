/**
 * 通知预警类型定义
 */

import type { PostureStatus } from './chat.types';

/** 通知类型 */
export type NoticeType = 
  | 'posture_alert'      // 坐姿异常提醒
  | 'task_reminder'      // 任务待完成提醒
  | 'device_offline'     // 设备离线提醒
  | 'low_battery'         // 电量不足提醒
  | 'dangerous_content'  // 危险内容提醒
  | 'weekly_report'      // 周报总结
  | 'streak_achievement' // 连续打卡成就
  | 'system';            // 系统通知

/** 通知级别 */
export type NoticeLevel = 'info' | 'warning' | 'urgent';

/** 通知状态 */
export type NoticeStatus = 'unread' | 'read' | 'archived';

/** 通知实体 */
export interface Notice {
  id: string;
  type: NoticeType;
  level: NoticeLevel;
  title: string;
  content: string;
  childId?: string;
  childName?: string;
  deviceId?: string;
  status: NoticeStatus;
  isParentOnly: boolean; // 是否仅家长可见
  data?: NoticeData;
  createdAt: string;
  readAt?: string;
}

/** 通知附加数据 */
export interface NoticeData {
  taskId?: string;
  taskName?: string;
  postureStatus?: PostureStatus;
  duration?: number;
  batteryLevel?: number;
  reportUrl?: string;
  achievementId?: string;
  points?: number;
  streakDays?: number;
}

/** 通知列表查询 */
export interface NoticeQuery {
  childId?: string;
  type?: NoticeType;
  level?: NoticeLevel;
  status?: NoticeStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

/** 标记已读请求 */
export interface MarkReadRequest {
  noticeIds: string[];
}

/** 创建通知请求 */
export interface CreateNoticeRequest {
  type: NoticeType;
  level: NoticeLevel;
  title: string;
  content: string;
  childId?: string;
  deviceId?: string;
  data?: NoticeData;
  isParentOnly?: boolean;
}

/** 通知统计 */
export interface NoticeStats {
  total: number;
  unread: number;
  byType: Record<NoticeType, number>;
  byLevel: Record<NoticeLevel, number>;
}

/** 未读消息数 */
export interface UnreadCount {
  total: number;
  postureAlert: number;
  taskReminder: number;
  deviceOffline: number;
  dangerousContent: number;
  others: number;
}

/** 获取通知类型标签 */
export function getNoticeTypeLabel(type: NoticeType): string {
  const labels: Record<NoticeType, string> = {
    posture_alert: '坐姿提醒',
    task_reminder: '任务提醒',
    device_offline: '设备离线',
    low_battery: '电量不足',
    dangerous_content: '危险内容',
    weekly_report: '成长周报',
    streak_achievement: '打卡成就',
    system: '系统通知',
  };
  return labels[type];
}

/** 获取通知类型图标 */
export function getNoticeTypeIcon(type: NoticeType): string {
  const icons: Record<NoticeType, string> = {
    posture_alert: '👀',
    task_reminder: '📋',
    device_offline: '📴',
    low_battery: '🔋',
    dangerous_content: '⚠️',
    weekly_report: '📊',
    streak_achievement: '🏆',
    system: '🔔',
  };
  return icons[type];
}

/** 获取通知级别颜色 */
export function getNoticeLevelColor(level: NoticeLevel): string {
  const colors: Record<NoticeLevel, string> = {
    info: '#0984E3',
    warning: '#FDCB6E',
    urgent: '#D63031',
  };
  return colors[level];
}

/** 判断是否为紧急通知 */
export function isUrgentNotice(type: NoticeType): boolean {
  return ['dangerous_content', 'device_offline', 'low_battery'].includes(type);
}

/** 判断是否需要立即推送 */
export function shouldPushImmediately(type: NoticeType, level: NoticeLevel): boolean {
  if (level === 'urgent') return true;
  if (level === 'warning' && ['device_offline', 'low_battery', 'dangerous_content'].includes(type)) {
    return true;
  }
  return false;
}
