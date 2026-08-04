/**
 * Design Tokens - 应用设计变量统一入口
 *
 * 配色原则（Restrained Color）：
 *  - 单品主色 + 情感辅色
 *  - 80% 页面用中性灰 + 软色，只有高光时刻（打卡、勋章、解锁）才用鲜色
 *  - 语义固定：绿色 = 完成/成功，橙色 = 提醒/鼓励，紫色 = 情绪，蓝色 = 信息
 *  - 避免纯白 + 强对比 —— 卡片用 bg.card = #FFFFFF，页面用 bg.page = #FAF8F5（暖白纸感）
 *
 * 使用方式：
 *   import { palette, radius, spacing, fontSize, shadow } from '@/styles/designTokens';
 *   backgroundColor: palette.brand,
 *   borderRadius: radius.card,
 */

import { Platform } from 'react-native';

// ============ 颜色（单主色 + 情感辅色）============
export const palette = {
  // 品牌主色（温暖橙 = 孩子的暖）
  brand: '#FF8A65',
  brandLight: '#FFE5D0',     // 浅橙（背景 / 卡片底）
  brandDark: '#E66A45',

  // 薄荷绿（成功 / 进度 / 完成）
  success: '#4DB6AC',
  successLight: '#DFF7F5',
  successDark: '#2E8A82',

  // 紫罗兰（情感 / 情绪）
  gentle: '#A78BFA',
  gentleLight: '#EDE9FE',

  // 警示橙黄（提醒 / 鼓励）
  caution: '#FFB74D',
  cautionLight: '#FFF1E0',

  // 平静蓝（信息 / 链接）
  calm: '#5B7CFA',
  calmLight: '#EEF2FF',

  // 警告/危险
  warning: '#FFB74D',
  warningLight: '#FFF1E0',
  warningDark: '#E59A2A',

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

  // 背景（暖白纸感，避免纯白）
  bg: {
    page: '#FAF8F5',      // 暖白纸感页面底色
    card: '#FFFFFF',      // 卡片白
    subtle: '#F9FAFB',    // 弱化背景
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
  // 旧 primary 别名（兼容）
  primary: '#FF8A65',
  primaryLight: '#FFE5D0',
  primaryDark: '#E66A45',
} as const;

// ============ 圆角 ============
export const radius = {
  button: 8,
  input: 8,
  chip: 16,
  card: 20,           // 更柔和（16 → 20）
  largeCard: 24,
  pill: 999,
  round: 9999, // 圆形
  small: 8,
  xl: 20,
  large: 24,
} as const;

// ============ 间距（8 基础单位，更宽松）============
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

// ============ 字体大小（精简为7级）============
// 层级清晰：辅助(10) → 说明(12) → 正文(14) → 副标题(16) → 小标题(18) → 中标题(22) → 大标题(28) → 展示(32)
export const fontSize = {
  xs: 10,      // 辅助文字、标签
  sm: 12,      // 次要说明文字
  base: 14,    // 正文基础
  md: 16,      // 正文强调、副标题
  lg: 18,      // 小标题
  xl: 22,      // 中标题
  xxl: 28,     // 大标题/页面标题
  pageTitle: 28, // 页面大标题（别名，与xxl一致）
  display: 32,  // 展示文字/数字
} as const;

// ============ 字重（中文用 500 即可，不要 600+）============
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

// ============ 阴影层级（更柔和，避免 2019 年的 Material 硬阴影）============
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
  // 重阴影：弹窗 / 勋章（柔和版）
  heavy: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.10,
      shadowRadius: 16,
      elevation: 6,
    },
  }),
  // 彩色阴影：主按钮（品牌色）
  brand: Platform.select({
    web: { boxShadow: '0 4px 12px rgba(255, 138, 101, 0.30)' },
    default: {
      shadowColor: '#FF8A65',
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
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 8,
    },
  }),
  // 悬浮层（仅用于弹窗/勋章）
  lifted: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)' },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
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