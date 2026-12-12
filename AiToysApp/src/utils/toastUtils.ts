/**
 * Toast轻提示工具
 */

import { Platform } from 'react-native';
import { alert } from '@/store';

/** Toast显示时长 */
export type ToastDuration = 'short' | 'long';

/** Toast位置 */
export type ToastPosition = 'top' | 'center' | 'bottom';

/** Toast配置 */
export interface ToastConfig {
  message: string;
  duration?: ToastDuration;
  position?: ToastPosition;
}

/** Toast提示函数 */
export function toast(message: string, duration: ToastDuration = 'short'): void {
  if (Platform.OS === 'web') {
    console.info(`[Toast] ${message}`);
  }
  alert.show('', message);
}

/** 成功提示 */
export function toastSuccess(message: string): void {
  toast(`✓ ${message}`);
}

/** 错误提示 */
export function toastError(message: string): void {
  toast(`✗ ${message}`);
}

/** 信息提示 */
export function toastInfo(message: string): void {
  toast(`ℹ ${message}`);
}

/** 警告提示 */
export function toastWarning(message: string): void {
  toast(`⚠ ${message}`);
}

/** 确认对话框 */
export function confirm(
  title: string,
  message: string,
  onConfirm: () => void,
  onCancel?: () => void
): void {
  alert.show(title, message, [
    { text: '取消', style: 'cancel', onPress: onCancel },
    { text: '确定', style: 'default', onPress: onConfirm },
  ]);
}