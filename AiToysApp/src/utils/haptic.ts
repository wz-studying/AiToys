/**
 * Haptic 触感反馈
 *
 * iOS：使用 expo-haptics（Apple Taptic Engine）
 * Android：使用 expo-haptics 触发短振；降级到 Vibration API
 *
 * 用法：
 *   import { haptic } from '@/utils/haptic';
 *   haptic.light();    // 轻触（按钮）
 *   haptic.medium();   // 中触（开关、成功操作）
 *   haptic.heavy();    // 重触（重要确认）
 *   haptic.success();  // 成功反馈
 *   haptic.warning();  // 警告反馈
 *   haptic.error();    // 错误反馈
 *   haptic.selection();// 选择变化（Switch）
 */

import { Platform } from 'react-native';

// 动态加载 expo-haptics，未安装时降级为 Vibration
let Haptics: any = null;
try {
  Haptics = require('expo-haptics');
} catch (_e) {
  Haptics = null;
}

let Vibration: any = null;
try {
  Vibration = require('react-native').Vibration;
} catch (_e) {
  Vibration = null;
}

type ImpactStyle = 'light' | 'medium' | 'heavy';

function impact(style: ImpactStyle) {
  if (!Haptics) {
    // Android 降级
    if (Platform.OS === 'android' && Vibration) {
      const duration = style === 'light' ? 10 : style === 'medium' ? 20 : 30;
      Vibration.vibrate(duration);
    }
    return;
  }
  try {
    const ImpactStyle =
      style === 'light'
        ? Haptics.ImpactFeedbackStyle?.Light
        : style === 'medium'
        ? Haptics.ImpactFeedbackStyle?.Medium
        : Haptics.ImpactFeedbackStyle?.Heavy;
    if (ImpactStyle !== undefined) {
      Haptics.impactAsync(ImpactStyle).catch(() => {});
    }
  } catch (_e) {}
}

function notification(type: 'success' | 'warning' | 'error') {
  if (!Haptics) {
    if (Platform.OS === 'android' && Vibration) {
      const pattern =
        type === 'success' ? [0, 30, 80, 30]
        : type === 'warning' ? [0, 50, 50, 50]
        : [0, 80, 50, 80, 50, 80];
      Vibration.vibrate(pattern);
    }
    return;
  }
  try {
    const NotificationType =
      type === 'success'
        ? Haptics.NotificationFeedbackType?.Success
        : type === 'warning'
        ? Haptics.NotificationFeedbackType?.Warning
        : Haptics.NotificationFeedbackType?.Error;
    if (NotificationType !== undefined) {
      Haptics.notificationAsync(NotificationType).catch(() => {});
    }
  } catch (_e) {}
}

function selection() {
  if (!Haptics) return;
  try {
    Haptics.selectionAsync?.()?.catch(() => {});
  } catch (_e) {}
}

export const haptic = {
  light: () => impact('light'),
  medium: () => impact('medium'),
  heavy: () => impact('heavy'),
  success: () => notification('success'),
  warning: () => notification('warning'),
  error: () => notification('error'),
  selection,
};

export const isHapticAvailable = !!Haptics;