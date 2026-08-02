/**
 * 设计令牌（Design Tokens）— 暖色系
 *
 * 供家长端首页 / 玩具设置页共用。
 * 主色：温暖橙 #FF8A65
 *
 * 使用方式：
 *   import { Colors, Spacing, Radius, FontSize, Shadow } from '../../theme';
 *   <View style={{ backgroundColor: Colors.primary, borderRadius: Radius.card, padding: Spacing.lg }} />
 */

import { Platform } from 'react-native';

// ============ 颜色（暖色系）============
export const Colors = {
  // 主色：温暖橙
  primary: '#FF8A65',
  primaryLight: '#FFB59B',
  primaryLighter: '#FFE5D9',
  primaryDark: '#E66A45',

  // 辅助
  secondary: '#FFB74D',
  secondaryLight: '#FFE0B2',

  // 状态色
  success: '#52C41A',
  successLight: '#E7F7DD',
  warning: '#FAAD14',
  warningLight: '#FFF7E0',
  danger: '#FF4D4F',
  dangerLight: '#FFE5E5',
  info: '#4A90D9',

  // 中性灰
  white: '#FFFFFF',
  black: '#000000',

  // 背景
  background: '#FFF8F2',
  backgroundAlt: '#FFEFE0',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  cardAlt: '#FFFBF6',

  // 文本
  textPrimary: '#3A2A1F',
  textSecondary: '#8A6A55',
  textTertiary: '#BFA694',
  textInverse: '#FFFFFF',
  textLink: '#FF8A65',

  // 边框 / 分割
  border: '#F0E0D0',
  borderStrong: '#E0CAB5',
  divider: '#F5E8DA',

  // 习惯状态标识
  habitDone: '#52C41A',
  habitDoing: '#FF8A65',
  habitTodo: '#BFA694',

  // 阴影
  shadow: 'rgba(255, 138, 101, 0.18)',
  shadowStrong: 'rgba(230, 106, 69, 0.25)',
};

// ============ 间距（4 基础单位）============
export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

// ============ 圆角（圆润卡片）============
export const Radius = {
  none: 0,
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  card: 16,
  large: 24,
  pill: 999,
  round: 9999,
};

// ============ 字体大小 ============
export const FontSize = {
  xxs: 10,
  xs: 11,
  sm: 12,
  base: 14,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  huge: 32,
};

// ============ 字重 ============
export const FontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

// ============ 阴影（柔和）============
export const Shadow = {
  // 轻阴影：卡片
  light: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(255, 138, 101, 0.10)' },
    default: {
      shadowColor: '#FF8A65',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.10,
      shadowRadius: 6,
      elevation: 2,
    },
  }),
  // 中阴影：悬浮卡片 / 面板
  medium: Platform.select({
    web: { boxShadow: '0 4px 14px rgba(255, 138, 101, 0.18)' },
    default: {
      shadowColor: '#FF8A65',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 10,
      elevation: 4,
    },
  }),
  // 重阴影：弹窗
  heavy: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(255, 138, 101, 0.25)' },
    default: {
      shadowColor: '#FF8A65',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 8,
    },
  }),
  // 中性轻阴影
  soft: Platform.select({
    web: { boxShadow: '0 2px 6px rgba(58, 42, 31, 0.08)' },
    default: {
      shadowColor: '#3A2A1F',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
  }),
};

// 默认导出（聚合）
export default {
  Colors,
  Spacing,
  Radius,
  FontSize,
  FontWeight,
  Shadow,
};

// 任务规范导出：扁平化的 theme 对象（含 spacing/borderRadius）
// 兼容新代码 import { theme } from '@/theme';
import { borderRadius } from './spacing';
export const theme = {
  colors: {
    primary: '#FF8C42',
    primaryLight: '#FFB07C',
    primaryDark: '#E67A2E',
    secondary: '#4A90D9',
    secondaryLight: '#7AB0E8',
    success: '#52C41A',
    warning: '#FAAD14',
    danger: '#FF4D4F',
    text: '#333333',
    textSecondary: '#999999',
    textLight: '#CCCCCC',
    background: '#F5F7FA',
    cardBg: '#FFFFFF',
    border: '#E8ECF0',
    shadow: 'rgba(0,0,0,0.08)',
    highlight: '#FFF8F0',
    childBubble: '#E8F4FD',
    aiBubble: '#FFEDE0',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  borderRadius: {
    small: 8,
    medium: 12,
    large: 16,
    xlarge: 24,
    round: 999,
  },
};
export type Theme = typeof theme;