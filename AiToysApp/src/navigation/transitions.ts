/**
 * 页面转场动画配置
 *
 * expo-router 基于 React Navigation，默认已用 SlideFromRight。
 * 这里集中导出统一动画配置，便于后续接入自定义屏幕。
 *
 * 用法（在 Stack screenOptions 中）：
 *   import { transitionPresets } from '@/navigation/transitions';
 *   <Stack screenOptions={transitionPresets.default}>
 */

import { Platform } from 'react-native';

const duration = Platform.OS === 'ios' ? 280 : 220;

export const transitionPresets = {
  /** Push：从右向左滑入 */
  default: {
    animation: 'slide_from_right' as const,
    animationDuration: duration,
    gestureEnabled: true,
  },

  /** Modal：从底部滑入 */
  modal: {
    animation: 'slide_from_bottom' as const,
    animationDuration: duration,
    gestureEnabled: true,
    presentation: 'modal' as const,
  },

  /** 淡入淡出（适合 Splash / 启动屏）*/
  fade: {
    animation: 'fade' as const,
    animationDuration: 220,
    gestureEnabled: false,
  },

  /** 不带动画（适合立即切换）*/
  none: {
    animation: 'none' as const,
    animationDuration: 0,
    gestureEnabled: false,
  },
} as const;

export type TransitionPreset = keyof typeof transitionPresets;