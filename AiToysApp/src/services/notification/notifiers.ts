/**
 * 5 种业务通知 builder
 *
 * 集中维护所有文案模板，业务侧只需传 childName / habitName 等参数。
 *
 * 所有 builder 都受 setSettingStore 通知开关控制：
 *   - enabled=false → 全部不发
 *   - 按类型细分开关关闭 → 该类型不发
 */

import { useSettingStore } from '@/store/useSettingStore';
import { Platform } from 'react-native';
import { presentLocal, scheduleLocal } from './notificationService';
import type { NotificationPayload } from './types';

interface HabitReminderParams {
  habitId: string;
  habitName: string;
  childName: string;
  /** 计划时间后多久发（秒），默认提前 10 分钟 = -600 */
  triggerInSeconds?: number;
}

export async function notifyHabitReminder(p: HabitReminderParams) {
  if (!shouldNotify('habitReminder')) return;
  const payload: NotificationPayload = {
    category: 'habit_reminder',
    title: `该${p.habitName}啦`,
    body: `小智在等${p.childName}哦！`,
    data: {
      deeplink: `/(tabs)/index?highlightHabitId=${p.habitId}`,
      habitId: p.habitId,
      habitName: p.habitName,
      childName: p.childName,
    },
  };
  const delay = p.triggerInSeconds ?? -600;
  if (delay <= 0) {
    await scheduleLocal(payload, Math.abs(delay));
  } else {
    await scheduleLocal(payload, delay);
  }
}

interface HabitCompletedParams {
  habitId: string;
  habitName: string;
  habitIcon?: string;
  childName: string;
  points?: number;
  streak?: number;
}

export async function notifyHabitCompleted(p: HabitCompletedParams) {
  if (!shouldNotify('habitCompleted')) return;
  const payload: NotificationPayload = {
    category: 'habit_completed',
    title: '🎉 太棒了！',
    body: `${p.childName} 完成了『${p.habitName}』！`,
    data: {
      deeplink: '/(tabs)/index?showCelebration=1',
      habitId: p.habitId,
      habitName: p.habitName,
      habitIcon: p.habitIcon,
      childName: p.childName,
      points: p.points,
      streak: p.streak,
    },
  };
  await presentLocal(payload);
}

interface FunnyQuoteParams {
  dialogueId: string;
  childName: string;
  /** 一句简短预览（可选） */
  preview?: string;
}

export async function notifyFunnyQuote(p: FunnyQuoteParams) {
  if (!shouldNotify('funnyQuote')) return;
  const body = p.preview
    ? `${p.childName} 说："${p.preview.slice(0, 30)}…"`
    : `${p.childName} 说了一句超有趣的话！`;
  const payload: NotificationPayload = {
    category: 'funny_quote',
    title: '📻 今日童言无忌',
    body,
    data: {
      deeplink: `/Chat/Detail?id=${p.dialogueId}`,
      dialogueId: p.dialogueId,
      childName: p.childName,
    },
  };
  await presentLocal(payload);
}

interface MedalUnlockedParams {
  medalId: string | number;
  medalName: string;
  medalIcon?: string;
  childName: string;
}

export async function notifyMedalUnlocked(p: MedalUnlockedParams) {
  if (!shouldNotify('medal')) return;
  const payload: NotificationPayload = {
    category: 'medal_unlocked',
    title: '🏅 获得新勋章！',
    body: `${p.childName} 获得了『${p.medalName}』勋章！`,
    data: {
      deeplink: '/MedalWall',
      medalId: p.medalId,
      medalName: p.medalName,
      medalIcon: p.medalIcon,
      childName: p.childName,
    },
  };
  await presentLocal(payload);
}

interface DeviceLowBatteryParams {
  battery: number; // 0-100
}

export async function notifyDeviceLowBattery(p: DeviceLowBatteryParams) {
  if (!shouldNotify('device')) return;
  // Web 端：用 toast 兜底，让浏览器里也能看到"真实通知"的反馈
  if (Platform.OS === 'web') {
    try {
      const { toast } = await import('@/store/useToastStore');
      toast.warning(`🔋 小智电量提醒：只剩 ${p.battery}%，该充电啦`, '低电量预警');
    } catch {}
    return;
  }
  const payload: NotificationPayload = {
    category: 'device_low_battery',
    title: '🔋 小智电量提醒',
    body: `小智电量只剩${p.battery}%，该充电啦`,
    data: {
      deeplink: '/DeviceBind',
      battery: p.battery,
    },
  };
  await presentLocal(payload);
}

export async function notifyDeviceOffline() {
  if (!shouldNotify('device')) return;
  if (Platform.OS === 'web') {
    try {
      const { toast } = await import('@/store/useToastStore');
      toast.error('小智离线了', '设备离线通知');
    } catch {}
    return;
  }
  const payload: NotificationPayload = {
    category: 'device_offline',
    title: '小智离线了',
    body: '小智断开了连接，去看看吧',
    data: {
      deeplink: '/DeviceBind',
    },
  };
  await presentLocal(payload);
}

interface WeeklyReportParams {
  completedCount: number;
  medalCount: number;
}

export async function notifyWeeklyReport(p: WeeklyReportParams) {
  if (!shouldNotify('weeklyReport')) return;
  const payload: NotificationPayload = {
    category: 'weekly_report',
    title: '📊 本周成长报告',
    body: `本周完成${p.completedCount}个习惯，获得${p.medalCount}枚勋章`,
    data: {
      deeplink: '/(tabs)/index?tab=report',
      reportId: `weekly-${Date.now()}`,
      completedCount: p.completedCount,
      medalCount: p.medalCount,
    },
  };
  await presentLocal(payload);
}

/**
 * 统一检查通知偏好
 */
function shouldNotify(key:
  | 'enabled'
  | 'habitReminder'
  | 'habitCompleted'
  | 'funnyQuote'
  | 'medal'
  | 'device'
  | 'weeklyReport'
): boolean {
  const prefs = useSettingStore.getState().notificationPrefs;
  if (!prefs || !prefs.enabled) return false;
  return prefs[key] !== false;
}

/**
 * 周报定时器（每周日晚 20:00）
 */
export function scheduleWeeklyReport() {
  // 在 node 端或无通知 SDK 时跳过
  const now = new Date();
  const nextSunday20 = new Date(now);
  nextSunday20.setHours(20, 0, 0, 0);
  const day = nextSunday20.getDay();
  // 周日 = 0，距离下个周日 7 天；如果今天已是周日且时间已过，则下个周日
  let deltaDays = (7 - day) % 7;
  if (deltaDays === 0 && nextSunday20.getTime() <= now.getTime()) {
    deltaDays = 7;
  }
  nextSunday20.setDate(nextSunday20.getDate() + deltaDays);
  const seconds = Math.floor((nextSunday20.getTime() - now.getTime()) / 1000);

  // 占位数据，到时由真实数据替换
  scheduleLocal(
    {
      category: 'weekly_report',
      title: '📊 本周成长报告',
      body: '本周完成 X 个习惯，获得 Y 枚勋章',
      data: { deeplink: '/(tabs)/index?tab=report' },
    },
    seconds,
  );
}