/**
 * 习惯打卡任务类型定义
 */

import type { ChatMessageMetadata } from './chat.types';

/** 任务类型 */
export type HabitTaskType = 
  | 'sleep'      // 作息类：早睡早起
  | 'hygiene'    // 卫生类：饭前洗手、按时刷牙
  | 'study'      // 学习类：绘本阅读、练字、背单词、口算
  | 'exercise'   // 运动类：跳绳、拉伸、户外活动
  | 'eye_care';  // 护眼类：远眺、端正坐姿、减少屏幕时长

/** 任务状态 */
export type HabitTaskStatus = 'active' | 'paused' | 'completed' | 'expired';

/** 打卡记录状态 */
export type CheckInStatus = 'completed' | 'missed' | 'pending' | 'skipped';

/** 任务提醒时间 */
export interface TaskReminder {
  enabled: boolean;
  times: string[]; // HH:mm 格式
}

/** 习惯任务 */
export interface HabitTask {
  id: string;
  parentId: string;
  childId: string;
  childName?: string;
  name: string;
  description?: string;
  type: HabitTaskType;
  points: number;
  status: HabitTaskStatus;
  reminder: TaskReminder;
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

/** 打卡记录 */
export interface CheckInRecord {
  id: string;
  taskId: string;
  taskName: string;
  childId: string;
  childName: string;
  date: string;
  status: CheckInStatus;
  completedAt?: string;
  points: number;
  bonusPoints: number;
  note?: string;
  metadata?: ChatMessageMetadata;
}

/** 创建任务请求 */
export interface CreateHabitTaskRequest {
  childId: string;
  name: string;
  description?: string;
  type: HabitTaskType;
  points?: number;
  reminder?: TaskReminder;
  startDate: string;
  endDate?: string;
}

/** 更新任务请求 */
export interface UpdateHabitTaskRequest {
  id: string;
  name?: string;
  description?: string;
  type?: HabitTaskType;
  points?: number;
  status?: HabitTaskStatus;
  reminder?: TaskReminder;
  endDate?: string;
}

/** 打卡请求 */
export interface CheckInRequest {
  taskId: string;
  childId: string;
  date: string;
  note?: string;
}

/** 打卡响应 */
export interface CheckInResponse {
  record: CheckInRecord;
  pointsAwarded: number;
  streakDays: number;
  bonusPoints: number;
  achievement?: string;
}

/** 打卡日历项 */
export interface CalendarDayItem {
  date: string;
  day: number;
  isToday: boolean;
  isCurrentMonth: boolean;
  checkInStatus?: CheckInStatus;
  checkInRecord?: CheckInRecord;
}

/** 打卡日历 */
export interface CheckInCalendar {
  year: number;
  month: number;
  days: CalendarDayItem[];
  totalCompleted: number;
  totalMissed: number;
  currentStreak: number;
  longestStreak: number;
}

/** 任务完成统计 */
export interface TaskCompletionStats {
  taskId: string;
  taskName: string;
  totalDays: number;
  completedDays: number;
  missedDays: number;
  completionRate: number;
  currentStreak: number;
  longestStreak: number;
  totalPoints: number;
}

/** 获取任务类型标签 */
export function getTaskTypeLabel(type: HabitTaskType): string {
  const labels: Record<HabitTaskType, string> = {
    sleep: '作息',
    hygiene: '卫生',
    study: '学习',
    exercise: '运动',
    eye_care: '护眼',
  };
  return labels[type];
}

/** 获取任务类型图标 */
export function getTaskTypeIcon(type: HabitTaskType): string {
  const icons: Record<HabitTaskType, string> = {
    sleep: '🌙',
    hygiene: '🧼',
    study: '📚',
    exercise: '🏃',
    eye_care: '👀',
  };
  return icons[type];
}

/** 获取任务类型颜色 */
export function getTaskTypeColor(type: HabitTaskType): string {
  const colors: Record<HabitTaskType, string> = {
    sleep: '#6C5CE7',
    hygiene: '#00B894',
    study: '#0984E3',
    exercise: '#FDCB6E',
    eye_care: '#E17055',
  };
  return colors[type];
}

/** 获取打卡状态标签 */
export function getCheckInStatusLabel(status: CheckInStatus): string {
  const labels: Record<CheckInStatus, string> = {
    completed: '已完成',
    missed: '未完成',
    pending: '待打卡',
    skipped: '已跳过',
  };
  return labels[status];
}

/** 计算连续打卡天数 */
export function calculateStreak(records: CheckInRecord[]): number {
  if (!records.length) return 0;
  
  const sortedRecords = [...records]
    .filter(r => r.status === 'completed')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  if (!sortedRecords.length) return 0;
  
  let streak = 1;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  for (let i = 0; i < sortedRecords.length - 1; i++) {
    const current = new Date(sortedRecords[i].date);
    const next = new Date(sortedRecords[i + 1].date);
    current.setHours(0, 0, 0, 0);
    next.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((current.getTime() - next.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}
