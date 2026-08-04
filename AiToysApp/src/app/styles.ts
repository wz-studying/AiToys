/**
 * 首页样式表（从 index.tsx 拆出）
 * 所有样式使用 designTokens 变量，保持视觉一致性
 */

import { StyleSheet, Platform } from 'react-native';
import { palette, spacing, fontSize, fontWeight, radius, shadow } from '@/styles/designTokens';

export const homeStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg.page },
  scroll: { paddingBottom: 24 },

  // ===== 空状态 =====
  fullCenter: {
    flex: 1,
    backgroundColor: palette.bg.page,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
    lineHeight: 24,
  },
  emptySubText: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: palette.brand,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: radius.pill,
    ...shadow.brand,
  },
  primaryBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  // ===== App Bar =====
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: palette.bg.page,
  },
  appBarLeft: { flexDirection: 'row', alignItems: 'center' },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.calm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 18 },
  appName: { fontSize: 17, fontWeight: '700', marginLeft: 6, color: palette.text.primary },

  childSwitcher: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 8,
    maxWidth: 180,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(15, 23, 42, 0.08)' },
      default: {
        shadowColor: palette.text.primary,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
      },
    }),
  },
  childSwitcherName: {
    fontSize: 14,
    color: palette.text.primary,
    fontWeight: '600',
    maxWidth: 130,
  },
  childSwitcherArrow: {
    fontSize: 10,
    color: palette.text.secondary,
    marginLeft: 6,
  },

  appBarRight: { flexDirection: 'row', alignItems: 'center' },
  bellBtn: { padding: 4, marginRight: 8, position: 'relative' },
  bellIcon: { fontSize: 22 },
  bellBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: { color: palette.text.inverse, fontSize: 10, fontWeight: '700' },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.caution,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: palette.text.inverse, fontSize: 14, fontWeight: '700' },

  // ===== 今日概况 =====
  todayCard: {
    backgroundColor: palette.bg.card,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 16,
    padding: spacing.md,
    ...Platform.select({
      web: { boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: palette.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
      },
    }),
  },
  todayHeader: { marginBottom: spacing.md },
  childRow: { flexDirection: 'row', alignItems: 'center' },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  childAvatarEmoji: { fontSize: 22 },
  childName: { fontSize: 17, fontWeight: '700', color: palette.text.primary },
  childMeta: { fontSize: 12, color: palette.text.secondary, marginTop: 2 },
  detailLink: { fontSize: 13, color: palette.calm, fontWeight: '500' },
  todayDate: {
    fontSize: 12,
    color: palette.text.tertiary,
    marginTop: 6,
    textAlign: 'right',
  },

  todayStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: palette.border.default,
  },
  statLabel: {
    fontSize: 11,
    color: palette.text.tertiary,
    marginTop: 6,
  },

  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: { fontSize: 18, fontWeight: '700', color: palette.text.primary },
  ringSubText: { fontSize: 10, color: palette.text.tertiary, marginTop: 1 },

  emotionEmoji: {
    fontSize: 28,
    width: 52,
    height: 52,
    borderRadius: 26,
    textAlign: 'center',
    lineHeight: 52,
  },
  emotionEmpty: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emotionEmptyEmoji: { fontSize: 26 },
  emotionLabel: {
    fontSize: 14,
    color: palette.text.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  tapHint: {
    fontSize: 10,
    color: palette.calm,
    marginTop: 2,
  },

  pointsEmoji: { fontSize: 28, marginBottom: 4 },
  pointsValue: {
    fontSize: 16,
    fontWeight: '700',
    color: palette.caution,
  },

  // ===== 快捷入口（卡片式设计）=====
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: palette.bg.card,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.largeCard,
    padding: 6,
    ...Platform.select({
      web: { boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)' },
      default: {
        shadowColor: palette.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 3,
      },
    }),
  },
  // 每个快捷入口卡片
  quickItem: {
    width: '50%', // 2x2 网格
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  quickIconWrap: {
    position: 'relative',
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.danger,
    borderWidth: 2,
    borderColor: palette.bg.card,
  },
  quickIcon: { fontSize: 28, marginBottom: 4 },
  quickLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
    marginBottom: 4,
  },
  // 进度条（用于打卡卡片）
  quickProgress: {
    width: '80%',
    height: 4,
    backgroundColor: palette.border.default,
    borderRadius: 2,
    overflow: 'hidden',
  },
  quickProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  quickSubLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
  },

  // ===== 设备卡 =====
  deviceCard: {
    backgroundColor: palette.bg.card,
    marginHorizontal: spacing.md,
    marginBottom: 12,
    borderRadius: 16,
    padding: 14,
    position: 'relative',
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: palette.text.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  deviceTitleRow: { flexDirection: 'row', alignItems: 'center' },
  deviceName: { fontSize: 15, fontWeight: '600', color: palette.text.primary },
  deviceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  onlineDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
  onlineText: { fontSize: 12, fontWeight: '500' },
  deviceArrow: {
    position: 'absolute',
    right: 0,
    top: 14,
    fontSize: 18,
    color: palette.text.tertiary,
  },
  deviceBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deviceBadge: {
    backgroundColor: palette.calmLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  deviceBadgeText: { fontSize: 12, color: palette.calm, fontWeight: '600' },
  batteryRow: { flexDirection: 'row', alignItems: 'center' },
  batteryIcon: { fontSize: 14, marginRight: 4 },
  batteryText: { fontSize: 13, color: palette.text.primary, fontWeight: '600' },

  // ===== 切换面板 =====
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  switcherSheet: {
    backgroundColor: palette.bg.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    paddingBottom: 24,
  },
  switcherHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border.default,
    marginVertical: 8,
  },
  switcherTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: palette.text.primary,
    paddingVertical: 12,
  },
  switcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  switcherRowActive: { backgroundColor: palette.calmLight },
  switcherAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  switcherAvatarText: { fontSize: 16, fontWeight: '600', color: palette.caution },
  switcherName: { fontSize: 15, color: palette.text.primary, fontWeight: '600' },
  switcherMeta: { fontSize: 12, color: palette.text.tertiary, marginTop: 2 },
  switcherCheck: { fontSize: 18, color: palette.calm, fontWeight: '700' },
  switcherAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: palette.bg.subtle,
  },
  switcherAddIcon: {
    fontSize: 18,
    color: palette.calm,
    marginRight: 6,
    fontWeight: '700',
  },
  switcherAddText: { fontSize: 14, color: palette.calm, fontWeight: '600' },

  // ===== 电量预警条 =====
  batteryAlertBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warningLight,
    marginHorizontal: spacing.md,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: palette.warning,
  },
  batteryAlertBarWarn: {
    backgroundColor: palette.warningLight,
    borderLeftColor: palette.warning,
  },
  batteryAlertBarDanger: {
    backgroundColor: palette.dangerLight,
    borderLeftColor: palette.danger,
  },
  batteryAlertEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  batteryAlertText: {
    flex: 1,
    fontSize: 13,
    color: palette.text.primary,
    fontWeight: '500',
  },
  batteryAlertArrow: {
    fontSize: 22,
    color: palette.text.tertiary,
    marginLeft: 4,
  },

  // ===== 主动沟通提示 =====
  proactiveHintBox: {
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    paddingBottom: 4,
  },
  proactiveHint: {
    fontSize: 13,
    color: palette.caution,
    fontWeight: '500',
  },

  // ===== 童言无忌预览 =====
  quotesSection: {
    marginHorizontal: spacing.md,
    marginTop: 8,
    marginBottom: 8,
  },
  quotesSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.text.primary,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  quotesCard: {
    backgroundColor: palette.bg.card,
    borderRadius: 16,
    padding: 14,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: palette.text.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: palette.warningLight,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  quoteEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  quoteContent: {
    flex: 1,
    fontSize: 14,
    color: palette.brandDark,
    lineHeight: 20,
  },
  quotesEmpty: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  quotesEmptyEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  quotesEmptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: palette.text.primary,
    marginBottom: 2,
  },
  quotesEmptySub: {
    fontSize: 12,
    color: palette.text.secondary,
  },
  bubbleRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  bubbleKid: {
    justifyContent: 'flex-start',
  },
  bubbleAi: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleKidBg: {
    backgroundColor: palette.calmLight,
  },
  bubbleAiBg: {
    backgroundColor: palette.brandLight,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleKidText: {
    color: palette.calm,
  },
  bubbleAiText: {
    color: palette.brand,
  },
});
