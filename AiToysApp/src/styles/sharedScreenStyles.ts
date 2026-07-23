/**
 * 本轮新建页面共享的 styles
 *
 * 设计：把 8 个新建页面里最常用的 styles 集中在这里，
 *       让所有页面真正"长得一样"。
 */

import { StyleSheet, Platform } from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  lineHeight,
  shadow,
} from './designTokens';

// ============ 顶部导航 ============
export const headerStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    backgroundColor: palette.bg.page,
  },
  backArrow: {
    fontSize: 28,
    color: palette.text.primary,
    lineHeight: 28,
  },
  title: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  iconBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 22 },
});

// ============ 页面容器 ============
export const layoutStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  scroll: {
    paddingBottom: spacing.xxl,
  },
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.page,
    padding: spacing.xl,
  },
});

// ============ 卡片 ============
export const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  cardLarge: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.light,
  },
});

// ============ 按钮 ============
export const buttonStyles = StyleSheet.create({
  primary: {
    flex: 1,
    height: 48,
    borderRadius: radius.button,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xxs,
    ...shadow.brand,
  },
  primaryText: {
    color: palette.white,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  secondary: {
    flex: 1,
    height: 48,
    borderRadius: radius.button,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xxs,
  },
  secondaryText: {
    color: palette.text.primary,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  disabled: { opacity: 0.5 },
  smBtn: {
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============ 输入框 ============
export const inputStyles = StyleSheet.create({
  input: {
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.input,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    fontSize: fontSize.base,
    color: palette.text.primary,
    borderWidth: 1,
    borderColor: palette.border.default,
    minHeight: 44,
  },
  inputError: {
    borderColor: palette.danger,
    backgroundColor: palette.dangerLight,
  },
  label: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: spacing.xxs,
    fontWeight: fontWeight.medium,
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xxs,
  },
  errorText: {
    fontSize: fontSize.xs,
    color: palette.danger,
    marginTop: spacing.xxs,
  },
});

// ============ 标签 / Chip ============
export const chipStyles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.chip,
    backgroundColor: palette.bg.subtle,
    marginRight: spacing.xs,
    marginVertical: spacing.xxs,
    borderWidth: 1,
    borderColor: palette.border.default,
  },
  chipActive: {
    backgroundColor: palette.primaryLight,
    borderColor: palette.primary,
  },
  chipText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  chipTextActive: {
    color: palette.primary,
    fontWeight: fontWeight.semibold,
  },
});

// ============ 文本 ============
export const textStyles = StyleSheet.create({
  h1: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  h2: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  h3: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  body: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    lineHeight: lineHeight.base,
  },
  caption: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  small: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
});

// ============ 空态 ============
export const emptyStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: spacing.xl,
  },
  emoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  desc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: lineHeight.base,
    marginBottom: spacing.xs,
  },
  tip: {
    fontSize: fontSize.xs,
    color: palette.brand,
    fontWeight: fontWeight.medium,
    marginTop: spacing.xs,
  },
});

// ============ 模态框 / 弹层 ============
export const modalStyles = StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: palette.bg.card,
    borderTopLeftRadius: radius.largeCard,
    borderTopRightRadius: radius.largeCard,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border.default,
    marginVertical: spacing.xs,
  },
  title: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    paddingVertical: spacing.sm,
  },
});

// ============ 骨架 ============
export const skeletonStyles = StyleSheet.create({
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    opacity: 0.6,
  },
  line: {
    height: 12,
    borderRadius: 4,
    backgroundColor: palette.gray[200],
    marginVertical: spacing.xxs,
  },
});