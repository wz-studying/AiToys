/**
 * Design Tokens - 应用设计变量统一入口
 *
 * 主色：iOS 蓝（兼容现有页面）
 * 品牌强调：温暖橙 #FF8A65
 * 辅助：清新青绿 #4DB6AC
 *
 * 使用方式：
 *   import { palette, radius, spacing, fontSize, shadow } from '@/styles/designTokens';
 *   backgroundColor: palette.primary,
 *   borderRadius: radius.card,
 */

import { Platform } from 'react-native';

// ============ 颜色（中性 8 阶 + 语义色）============
export const palette = {
  // 主色（粉色）
  primary: '#FF85A2',         // 粉色主色调
  primaryLight: '#FFE5EA',
  primaryDark: '#E06A80',

  // 品牌强调（温暖橙）
  brand: '#FF8A65',
  brandLight: '#FFE5D0',
  brandDark: '#E66A45',

  // 辅助（青绿 / 成功）
  success: '#4DB6AC',
  successLight: '#DFF7F5',
  successDark: '#2E8A82',

  // 警告
  warning: '#FFB74D',
  warningLight: '#FFF1E0',
  warningDark: '#E59A2A',

  // 危险
  danger: '#EF5350',
  dangerLight: '#FFE5E5',
  dangerDark: '#C0392B',

  // 中性灰（8 阶，从浅到深）
  gray: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    700: '#616161',
    900: '#212121',
  },

  // 文本（语义化）
  text: {
    primary: '#0F172A',
    secondary: '#6B7280',
    tertiary: '#9AA3B2',
    inverse: '#FFFFFF',
  },

  // 背景（语义化）
  bg: {
    page: '#F2F4F7',     // 页面底色
    card: '#FFFFFF',     // 卡片
    subtle: '#F9FAFB',   // 弱化背景
    inverse: '#0F172A',  // 反色（深底）
  },

  // 边框
  border: {
    light: '#F3F4F6',
    default: '#E5E7EB',
    strong: '#D1D5DB',
  },

  // 兼容旧用法（避免一次性报错）
  white: '#FFFFFF',
  black: '#000000',
  error: '#FF3B30',
} as const;

// ============ 圆角 ============
export const radius = {
  button: 8,
  input: 8,
  chip: 16,
  card: 16,
  largeCard: 24,
  pill: 999,
  round: 9999, // 圆形
  small: 8,
  xl: 20,
  large: 24,
} as const;

// ============ 间距（4 基础单位）============
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
} as const;

// ============ 字体大小 ============
export const fontSize = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  xxxl: 32,
} as const;

// 兼容别名
const _fontAliases = {
  sm: fontSize.sm,
  lg: fontSize.lg,
  xl: fontSize.xl,
};

// ============ 字重 ============
export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

// ============ 行高 ============
export const lineHeight = {
  tight: 18,
  base: 22,
  relaxed: 26,
  loose: 32,
} as const;

// ============ 阴影层级 ============
export const shadow = {
  // 轻阴影：卡片
  light: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 1,
    },
  }),
  // 中阴影：悬浮按钮
  medium: Platform.select({
    web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.10)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 8,
      elevation: 4,
    },
  }),
  // 重阴影：弹窗 / Modal
  heavy: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(15, 23, 42, 0.20)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.20,
      shadowRadius: 16,
      elevation: 12,
    },
  }),
  // 彩色阴影：主按钮
  brand: Platform.select({
    web: { boxShadow: '0 4px 12px rgba(255, 133, 162, 0.30)' },
    default: {
      shadowColor: '#FF85A2',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.30,
      shadowRadius: 8,
      elevation: 4,
    },
  }),
  // 小阴影
  small: Platform.select({
    web: { boxShadow: '0 1px 4px rgba(15, 23, 42, 0.05)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
  }),
  // 大阴影
  large: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  }),
} as const;

// ============ 语义化封装：常用组合 ============
export const surfaces = {
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  largeCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.lg,
    ...shadow.light,
  },
  pillChip: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
} as const;

// ============ 全局聚合导出 ============
export const designTokens = {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  lineHeight,
  shadow,
  surfaces,
};

export default designTokens;