/**
 * Points - 共享样式
 */

import { StyleSheet, Platform } from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

export const commonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  // ===== 顶部导航 =====
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: palette.bg.card,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  headerRight: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: palette.text.primary,
  },

  // ===== 大积分卡（顶部） =====
  heroCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    backgroundColor: palette.brand,
    ...Platform.select({
      web: { boxShadow: '0 8px 24px rgba(255, 138, 101, 0.30)' },
      default: {
        shadowColor: palette.brand,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.30,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
  },
  heroLabel: {
    fontSize: fontSize.sm,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 4,
  },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  heroStar: {
    fontSize: 28,
    marginRight: 6,
    marginBottom: 4,
  },
  heroValue: {
    fontSize: 56,
    fontWeight: fontWeight.bold,
    color: '#fff',
    lineHeight: 64,
    letterSpacing: -1,
  },
  heroUnit: {
    fontSize: fontSize.md,
    color: 'rgba(255,255,255,0.85)',
    marginLeft: 4,
    marginBottom: 6,
    fontWeight: fontWeight.medium,
  },
  // 总积分下方"≈ X 次打卡"换算小字
  heroEqualHint: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.85)',
    marginTop: -8,
    marginBottom: spacing.sm,
  },

  // ===== 顶部引导 banner（积分 = 0 时强提示） =====
  guideBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 3,
    borderLeftColor: palette.brand,
  },
  guideBannerEmoji: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  guideBannerText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#5D4037',
    fontWeight: fontWeight.medium,
  },
  guideBannerLink: {
    fontSize: fontSize.xs,
    color: palette.brand,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.sm,
  },

  // 三卡用色：可兑换 / 已使用（用于 heroSubValue 派生样式）
  heroSubValueRedeem: {
    color: '#A5D6A7', // 绿色（突出"可兑换"）
  },
  heroSubValueUsed: {
    color: 'rgba(255,255,255,0.75)', // 灰白色（在橙色卡上仍可见但表示"已消耗"）
  },
  heroSubRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radius.largeCard,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    alignSelf: 'stretch',
    marginTop: 4,
  },
  heroSubItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroSubDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.30)',
    alignSelf: 'stretch',
  },
  heroSubLabel: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 2,
  },
  heroSubValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#fff',
  },
  heroSubUnit: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.75)',
    marginLeft: 2,
  },

  // ===== 卡片（白色） =====
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    ...shadow.light,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },

  // ===== 筛选 Tab =====
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.pill,
    padding: 4,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: palette.bg.card,
    ...shadow.light,
  },
  tabText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  tabTextActive: {
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
  },

  // ===== 趋势图 =====
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 140,
    paddingTop: spacing.lg,
    paddingBottom: 4,
    paddingHorizontal: 4,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  chartValue: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: 4,
    minHeight: 14,
  },
  chartBarTrack: {
    width: '70%',
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  chartBar: {
    width: '100%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: palette.primaryLight,
    minHeight: 4,
  },
  chartBarToday: {
    backgroundColor: palette.brand,
  },
  chartBarEmpty: {
    backgroundColor: palette.border.default,
    minHeight: 4,
  },
  chartLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 6,
  },
  chartLabelToday: {
    color: palette.brand,
    fontWeight: fontWeight.bold,
  },

  // ===== 积分记录 =====
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
  },
  recordIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  recordIconText: {
    fontSize: 20,
  },
  recordMid: {
    flex: 1,
  },
  recordTitle: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
    marginBottom: 2,
  },
  recordTag: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  recordRight: {
    alignItems: 'flex-end',
  },
  recordAmount: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginBottom: 2,
  },
  recordAmountIn: {
    color: palette.success,
  },
  recordAmountOut: {
    color: palette.danger,
  },
  recordTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },

  // ===== 空态 =====
  emptyFull: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.huge,
  },

  // ===== 列表骨架 =====
  listPadding: {
    paddingBottom: spacing.huge,
  },

  // ===== 底部按钮条 =====
  bottomBar: {
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border.light,
  },
  rulesText: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 16,
  },

  // ===== 规则 Modal =====
  rulesModalMask: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  rulesModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    ...shadow.light,
  },
  rulesModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  rulesModalEmoji: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  rulesModalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  rulesModalClose: {
    marginLeft: 'auto',
    fontSize: 22,
    color: palette.text.tertiary,
    paddingHorizontal: spacing.xs,
  },
  rulesModalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.bg.subtle,
  },
  rulesModalItemEmoji: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  rulesModalItemBody: {
    flex: 1,
  },
  rulesModalItemTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  rulesModalItemDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 20,
  },

  // ===== 空态（趋势图 / 可兑换激励） =====
  emptyChartWrap: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  emptyChartEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  emptyChartTitle: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },

  // 可兑换=0 提示卡
  redeemTipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: '#E8F5E9',
    borderLeftWidth: 3,
    borderLeftColor: '#66BB6A',
  },
  redeemTipEmoji: {
    fontSize: 26,
    marginRight: spacing.sm,
  },
  redeemTipText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#1B5E20',
    fontWeight: fontWeight.medium,
  },
  redeemRuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: palette.bg.subtle,
  },
  redeemRuleBtnText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },

  // ===== 商品网格 =====
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
  },
  productCard: {
    width: '47%',
    marginHorizontal: '1.5%',
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
    ...shadow.light,
  },
  productIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  productIconText: {
    fontSize: 36,
  },
  productName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
    textAlign: 'center',
  },
  productCost: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  redeemBtn: {
    alignSelf: 'stretch',
    minHeight: 36,
  },

  // ===== 确认弹窗 =====
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    alignItems: 'center',
  },
  modalEmoji: {
    fontSize: 56,
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: spacing.sm,
  },
  modalAction: {
    flex: 1,
  },

  // ===== 兑换记录行（兑换页底部） =====
  redeemHistory: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    ...shadow.light,
  },
  redeemHistoryTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
  },
  redeemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
  },
  redeemRowLast: {
    borderBottomWidth: 0,
  },
  redeemRowLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  redeemRowTitle: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  redeemRowTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  redeemRowCost: {
    fontSize: fontSize.md,
    color: palette.danger,
    fontWeight: fontWeight.bold,
  },
});
