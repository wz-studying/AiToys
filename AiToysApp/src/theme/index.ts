/**
 * Theme 统一入口（向后兼容层）
 *
 * 设计目标：
 * 1. 老的 `import { theme } from '@/theme'` + `theme.colors.xxx` 仍可用
 * 2. 老的 `import { Colors, Spacing, Radius, FontSize, Shadow } from '@/theme'` 仍可用
 * 3. 老的 `import { colors, spacing, borderRadius } from '@/theme'` 仍可用
 * 4. 实际值由 @/styles/designTokens 统一管理
 *
 * 推荐新代码：直接 import from '@/styles/designTokens'
 */

import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  lineHeight,
  shadow,
  surfaces,
} from '@/styles/designTokens';

// ============ colors（语义化命名）============
export const colors = {
  ...palette,
  primary: palette.primary,
  primaryLight: palette.primaryLight,
  primaryLighter: palette.primaryLight,
  primaryDark: palette.primaryDark,
  secondary: palette.brand,
  accent: palette.brand,
  success: palette.success,
  successBg: palette.successLight,
  warning: palette.warning,
  warningBg: palette.warningLight,
  danger: palette.danger,
  info: palette.brand,
  background: palette.bg.page,
  surface: palette.bg.card,
  card: palette.bg.card,
  cardBg: palette.bg.card,
  highlight: palette.primaryLight,
  border: palette.border.default,
  text: palette.text.primary,
  textPrimary: palette.text.primary,
  textSecondary: palette.text.secondary,
  textLight: palette.text.tertiary,
  textInverse: palette.text.inverse,
  shadow: '#0F172A',
  shadowColor: '#0F172A',
  white: palette.white,
  black: palette.black,
  error: palette.danger,
};

export { spacing };

// ============ borderRadius（带语义化别名）============
export const borderRadius = {
  ...radius,
  none: radius.none,
  xs: radius.xs,
  sm: radius.sm,
  small: radius.sm,
  md: radius.md,
  medium: radius.md,
  lg: radius.lg,
  large: radius.large,
  xl: radius.xl,
  xxl: radius.largeCard,
  xlarge: radius.largeCard,
  card: radius.card,
  pill: radius.pill,
  round: radius.round,
  full: radius.full,
};

export const fonts = {
  ...fontSize,
  ...fontWeight,
};

export { fontSize, fontWeight, lineHeight, shadow, radius, surfaces };

export const text = {
  ...colors,
  title: colors.textPrimary,
  body: colors.textPrimary,
  caption: colors.textSecondary,
  muted: colors.textLight,
  inverse: colors.textInverse,
};

export const typography = {
  fontSize,
  fontWeight,
  lineHeight,
};

// ============ 兼容旧用法别名 ===========
// 旧代码可能直接 import { Colors, Spacing, Radius, FontSize, Shadow }
export const Colors = colors;
export const Spacing = spacing;
export const Radius = radius;
export const FontSize = fontSize;
export const Shadow = shadow;

// ============ theme 聚合对象 ===========
export const theme = {
  colors,
  spacing,
  borderRadius,
  radius,
  fonts,
  fontSize,
  fontWeight,
  lineHeight,
  shadow,
  text,
  typography,
  palette,
  surfaces,
};

export type Theme = typeof theme;

export default theme;
