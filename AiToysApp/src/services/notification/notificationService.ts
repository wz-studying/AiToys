/**
 * 通知服务（基于 expo-notifications）
 *
 * 提供：
 *   - registerForPushNotifications: 权限请求 + Token 注册
 *   - setupChannels: Android Channel 注册（仅 Android 生效）
 *   - scheduleLocal: 本地通知（用于测试/习惯提醒）
 *   - presentLocal: 立即前台通知
 *   - isAvailable: 平台/SDK 是否可用
 *
 * 兼容性：
 *   - 未安装 expo-notifications 时退化为 console.log（UI 仍可工作）
 *   - Web 端直接返回不可用
 */

import { Platform } from 'react-native';
import type {
  NotificationPayload,
  NotificationCategory,
} from './types';

// ============ 动态加载 expo-notifications ============
let Notifications: any = null;
let Device: any = null;
try {
  Notifications = require('expo-notifications').default || require('expo-notifications');
} catch (_e) {
  Notifications = null;
}
try {
  Device = require('expo-device').default || require('expo-device');
} catch (_e) {
  Device = null;
}

// 在收到通知时的展示策略
if (Notifications) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (_e) {
    // 旧版 expo-notifications 字段不同
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: false,
          shouldSetBadge: true,
        }),
      });
    } catch (_e2) {}
  }
}

export const isAvailable = !!Notifications && Platform.OS !== 'web';

// ============ Channel 映射（Android）============
export const CHANNELS: Record<NotificationCategory, { id: string; name: string; importance: number }> = {
  habit_reminder:    { id: 'habit-reminder',    name: '习惯提醒', importance: 4 /* HIGH */ },
  habit_completed:   { id: 'habit-completed',   name: '打卡完成', importance: 3 /* DEFAULT */ },
  funny_quote:       { id: 'funny-quote',       name: '童言无忌', importance: 2 /* LOW */ },
  medal_unlocked:    { id: 'medal-unlocked',    name: '勋章解锁', importance: 3 /* DEFAULT */ },
  device_low_battery:{ id: 'device-low-battery',name: '设备低电', importance: 4 /* HIGH */ },
  device_offline:    { id: 'device-offline',    name: '设备离线', importance: 4 /* HIGH */ },
  weekly_report:     { id: 'weekly-report',     name: '周报',     importance: 2 /* LOW */ },
};

/**
 * 注册通知 Channel（Android）
 */
export async function setupChannels(): Promise<void> {
  if (!isAvailable || Platform.OS !== 'android') return;
  try {
    for (const cfg of Object.values(CHANNELS)) {
      await Notifications.setNotificationChannelAsync(cfg.id, {
        name: cfg.name,
        importance: cfg.importance,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF85A2',
      });
    }
  } catch (err) {
    console.warn('[notification] setupChannels failed:', err);
  }
}

/**
 * 请求通知权限并获取 Push Token
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (!isAvailable) return null;

  // Android 13+ 需要运行时权限
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: '默认通知',
        importance: 4,
      });
    } catch (_e) {}
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('[notification] permission denied');
    return null;
  }

  // 仅真实设备才获取 token
  if (Device && !Device.isDevice) {
    console.log('[notification] emulator: skip push token');
    return null;
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: undefined, // app.json 自动注入
    });
    return tokenData.data;
  } catch (err) {
    console.warn('[notification] getExpoPushTokenAsync failed:', err);
    return null;
  }
}

/**
 * 立即展示一条本地通知
 */
export async function presentLocal(payload: NotificationPayload): Promise<void> {
  if (!isAvailable) {
    console.log('[notification:mock]', payload.category, payload.title, payload.body);
    return;
  }

  const channel = CHANNELS[payload.category];

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: payload.title,
        body: payload.body,
        data: payload.data || {},
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: channel.id } : {}),
      },
      trigger: null, // 立即
    });
  } catch (err) {
    console.warn('[notification] presentLocal failed:', err);
  }
}

/**
 * 延时本地通知（trigger 为秒数或 Date）
 */
export async function scheduleLocal(
  payload: NotificationPayload,
  triggerSeconds: number,
): Promise<string | null> {
  if (!isAvailable) {
    console.log('[notification:mock:schedule]', payload.category, payload.title, `+${triggerSeconds}s`);
    return null;
  }
  const channel = CHANNELS[payload.category];
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: payload.title,
        body: payload.body,
        data: payload.data || {},
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: channel.id } : {}),
      },
      trigger: {
        seconds: Math.max(1, triggerSeconds),
        ...(Platform.OS === 'ios' ? { repeats: false } : {}),
      },
    });
  } catch (err) {
    console.warn('[notification] scheduleLocal failed:', err);
    return null;
  }
}

/**
 * 取消已排程的通知
 */
export async function cancelNotification(id: string): Promise<void> {
  if (!isAvailable) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (_e) {}
}

/**
 * 取消所有已排程通知
 */
export async function cancelAll(): Promise<void> {
  if (!isAvailable) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (_e) {}
}

/**
 * 周报定时调度（每周日 19:00 触发）
 *
 * 通过周期性本地通知实现，固定每周日 19:00 提醒。
 * 真实场景下，统计周报应来自服务端（携带真实数据），本地仅用于占位。
 */
export async function scheduleWeeklyReport(): Promise<string | null> {
  if (!isAvailable) {
    console.log('[notification:mock] scheduleWeeklyReport weekly-sunday-19:00');
    return null;
  }
  const channel = CHANNELS.weekly_report;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: '📊 本周成长报告',
        body: '本周完成了一些习惯，去看看小宝贝的成长吧！',
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: channel.id } : {}),
      },
      trigger: {
        // expo-notifications 支持 weekday + hour
        weekday: 1, // Sunday=1
        hour: 19,
        minute: 0,
        repeats: true,
      },
    });
  } catch (err) {
    console.warn('[notification] scheduleWeeklyReport failed:', err);
    return null;
  }
}

export { Notifications, Device };