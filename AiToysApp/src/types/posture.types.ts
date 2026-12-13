/**
 * 坐姿监测类型定义
 */

import { postureLevel } from '@/styles/decorTokens';

/** 坐姿状态 */
export type PostureStatus = 'normal' | 'low_head' | 'hunchback' | 'lying' | 'unknown';

/** 坐姿监测数据 */
export interface PostureData {
  id: string;
  deviceId: string;
  childId: string;
  status: PostureStatus;
  confidence: number; // 置信度 0-100
  duration: number; // 持续时间（秒）
  timestamp: string;
}

/** 实时坐姿状态 */
export interface RealTimePostureState {
  deviceId: string;
  status: PostureStatus;
  isAbnormal: boolean;
  duration: number;
  lastUpdate: string;
}

/** 坐姿提醒级别 */
export type PostureAlertLevel = 'none' | 'mild' | 'moderate' | 'severe';

/** 坐姿提醒记录 */
export interface PostureAlert {
  id: string;
  deviceId: string;
  childId: string;
  childName: string;
  level: PostureAlertLevel;
  status: PostureStatus;
  message: string;
  duration: number;
  parentNotified: boolean;
  createdAt: string;
  resolvedAt?: string;
}

/** 坐姿报告 */
export interface PostureReport {
  id: string;
  childId: string;
  childName: string;
  deviceId: string;
  date: string;
  totalDuration: number; // 总监测时长（分钟）
  goodPostureDuration: number; // 良好时长（分钟）
  goodPostureRate: number; // 良好率百分比
  alertCount: number; // 异常提醒次数
  averageConfidence: number; // 平均置信度
  postureDistribution: PostureDistribution;
  summary: string;
  advice: string;
  createdAt: string;
}

/** 坐姿分布统计 */
export interface PostureDistribution {
  normal: number;      // 标准坐姿百分比
  low_head: number;     // 低头百分比
  hunchback: number;    // 驼背百分比
  lying: number;        // 躺卧百分比
}

/** 坐姿统计数据查询 */
export interface PostureStatsQuery {
  childId: string;
  deviceId?: string;
  startDate: string;
  endDate: string;
  groupBy?: 'hour' | 'day' | 'week';
}

/** 坐姿趋势数据 */
export interface PostureTrendData {
  date: string;
  goodPostureRate: number;
  alertCount: number;
  totalDuration: number;
}

/** 坐姿历史记录查询 */
export interface PostureHistoryQuery {
  childId: string;
  deviceId?: string;
  startDate?: string;
  endDate?: string;
  status?: PostureStatus;
  page?: number;
  pageSize?: number;
}

/** 坐姿目标设置 */
export interface PostureGoal {
  childId: string;
  dailyGoodPostureMinutes: number; // 每日目标良好坐姿时长（分钟）
  alertThresholdMinutes: number;   // 异常提醒阈值（分钟）
  reminderEnabled: boolean;
}

/** 获取坐姿提醒级别标签 */
export function getAlertLevelLabel(level: PostureAlertLevel): string {
  const labels: Record<PostureAlertLevel, string> = {
    none: '无',
    mild: '轻度',
    moderate: '中度',
    severe: '重度',
  };
  return labels[level];
}

/** 获取坐姿提醒级别颜色 */
export function getAlertLevelColor(level: PostureAlertLevel): string {
  return postureLevel[level];
}

/** 根据持续时间判断提醒级别 */
export function calculateAlertLevel(durationSeconds: number, status: PostureStatus): PostureAlertLevel {
  if (status === 'normal') return 'none';
  
  if (durationSeconds < 60) return 'mild';
  if (durationSeconds < 180) return 'moderate';
  return 'severe';
}

/** 计算良好坐姿率 */
export function calculateGoodPostureRate(goodDuration: number, totalDuration: number): number {
  if (totalDuration === 0) return 0;
  return Math.round((goodDuration / totalDuration) * 100);
}

/** 格式化时长显示 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}分钟`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
}

/** 获取坐姿状态描述 */
export function getPostureStatusDescription(status: PostureStatus): string {
  const descriptions: Record<PostureStatus, string> = {
    normal: '坐姿良好，继续保持！',
    low_head: '头部过低，请抬起头',
    hunchback: '背部弯曲，请坐直',
    lying: '检测到躺卧，请端正坐姿',
    unknown: '状态未知',
  };
  return descriptions[status];
}

/** 获取坐姿状态标签 */
export function getPostureStatusLabel(status: PostureStatus): string {
  const labels: Record<PostureStatus, string> = {
    normal: '标准坐姿',
    low_head: '低头',
    hunchback: '驼背',
    lying: '躺卧',
    unknown: '未知',
  };
  return labels[status];
}

/** 获取坐姿AI提醒消息 */
export function getPostureReminderMessage(status: PostureStatus, age: number): string {
  const isYoungChild = age <= 7;
  
  const messages: Record<PostureStatus, { young: string; old: string }> = {
    normal: {
      young: '哇，姿势好棒呀！继续保持哦~',
      old: '坐姿标准，继续保持！',
    },
    low_head: {
      young: '小脑袋低下去啦，抬起来看看前方哦~',
      old: '注意低头了，请抬头保持正确姿势',
    },
    hunchback: {
      young: '背背有点弯弯的，伸直会更帅/漂亮哦~',
      old: '背部有些弯曲，请挺直腰背',
    },
    lying: {
      young: '躺下休息一下可以，但要坐好才能看书学习哦~',
      old: '检测到躺卧，请坐好后再继续学习',
    },
    unknown: {
      young: '看不清你的姿势呢，坐好让我看看~',
      old: '无法检测姿势，请调整坐姿',
    },
  };
  
  return isYoungChild ? messages[status].young : messages[status].old;
}
