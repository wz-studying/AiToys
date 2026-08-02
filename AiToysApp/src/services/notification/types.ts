/**
 * 通知 payload 类型（前后端约定）
 *
 * 实际生产中由服务端（FCM/APNs）下发。本地测试时也复用此结构。
 */

export type NotificationCategory =
  | 'habit_reminder'      // 习惯提醒
  | 'habit_completed'     // 习惯完成
  | 'funny_quote'         // 童言无忌
  | 'medal_unlocked'      // 勋章解锁
  | 'device_low_battery'  // 设备低电
  | 'device_offline'      // 设备离线
  | 'weekly_report';      // 周报

/**
 * 标准通知 payload
 */
export interface NotificationPayload {
  category: NotificationCategory;
  title: string;
  body: string;
  data?: {
    /** 深链接跳转目标，例如 "/habit?highlight=xxx" */
    deeplink?: string;
    habitId?: string;
    habitName?: string;
    childName?: string;
    dialogueId?: string;
    reportId?: string;
    /** 习惯完成时携带积分与连续天数（用于庆典动画） */
    points?: number;
    streak?: number;
    habitIcon?: string;
    /** 设备通知时携带电量 */
    battery?: number;
    /** 周报通知时携带统计 */
    completedCount?: number;
    medalCount?: number;
    /** 勋章通知时携带图标与名称 */
    medalIcon?: string;
    medalName?: string;
    /** 勋章通知时携带 ID（跳转详情用） */
    medalId?: string | number;
    /** 设备离线时携带 deviceId */
    deviceId?: string | number;
  };
}

/**
 * deepLink 解析目标
 */
export interface DeepLinkTarget {
  pathname: string;
  params?: Record<string, string>;
}