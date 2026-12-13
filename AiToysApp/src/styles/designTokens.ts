
import { Platform } from 'react-native';

// ============ 圆角 ============
export const radius = {
  button: 8,
  input: 8,
  chip: 16,
  card: 20,
  largeCard: 24,
  pill: 999,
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
  base: 22,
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
} as const;

// ============ 全局聚合导出 ============
export const designTokens = {
  radius,
  spacing,
  fontSize,
  fontWeight,
  lineHeight,
  shadow,
};

export default designTokens;