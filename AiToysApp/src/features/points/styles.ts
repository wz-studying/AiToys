/**
 * Points - 共享样式
 */

import {
   StyleSheet,
  Platform,
} from 'react-native';
import { boxShadowOf } from '@/styles/shadow';
import {
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },
  // ===== 顶部导航 =====
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: c.card,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
  },
  headerRight: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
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
    color: c.textPrimary,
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
    backgroundColor: c.brand,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 8, blur: 24, color: c.brand, opacity: 0.30 }) },
      default: {
        boxShadow: boxShadowOf({ y: 8, blur: 16, color: c.brand, opacity: 0.30 }),
        elevation: 8,
      },
    }),
  },
  heroLabel: {
    fontSize: fontSize.sm,
    color: c.textOnBrandMuted,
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
    color: c.textInverse,
    lineHeight: 64,
    letterSpacing: -1,
  },
  heroUnit: {
    fontSize: fontSize.md,
    color: c.textOnBrandMuted,
    marginLeft: 4,
    marginBottom: 6,
    fontWeight: fontWeight.medium,
  },
  // 总积分下方"≈ X 次打卡"换算小字
  heroEqualHint: {
    fontSize: fontSize.xs,
    color: c.textOnBrandMuted,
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
    backgroundColor: c.tints.amber,
    borderLeftWidth: 3,
    borderLeftColor: c.brand,
  },
  guideBannerEmoji: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  guideBannerText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: c.brandText,
    fontWeight: fontWeight.medium,
  },
  guideBannerLink: {
    fontSize: fontSize.xs,
    color: c.brand,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.sm,
  },

  // 三卡用色：可兑换 / 已使用（用于 heroSubValue 派生样式）
  heroSubValueRedeem: {
    color: c.successText, // 绿色（突出"可兑换"）
  },
  heroSubValueUsed: {
    color: c.textOnBrandMuted, // 灰白色（在橙色卡上仍可见但表示"已消耗"）
  },
  heroSubRow: {
    flexDirection: 'row',
    backgroundColor: c.brandGlass,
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
    backgroundColor: c.brandGlassStrong,
    alignSelf: 'stretch',
  },
  heroSubLabel: {
    fontSize: fontSize.xs,
    color: c.textOnBrandMuted,
    marginBottom: 2,
  },
  heroSubValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: c.textInverse,
  },
  heroSubUnit: {
    fontSize: fontSize.xs,
    color: c.textOnBrandMuted,
    marginLeft: 2,
  },

  // ===== 卡片（白色） =====
  card: {
    backgroundColor: c.card,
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
    color: c.textPrimary,
  },

  // ===== 筛选 Tab =====
  tabBar: {
    flexDirection: 'row',
    backgroundColor: c.cardAlt,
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
    backgroundColor: c.card,
    ...shadow.light,
  },
  tabText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },
  tabTextActive: {
    color: c.textPrimary,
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
    color: c.textTertiary,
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
    backgroundColor: c.brandTint,
    minHeight: 4,
  },
  chartBarToday: {
    backgroundColor: c.brand,
  },
  chartBarEmpty: {
    backgroundColor: c.segmentBg,
    minHeight: 4,
  },
  chartLabel: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginTop: 6,
  },
  chartLabelToday: {
    color: c.brand,
    fontWeight: fontWeight.bold,
  },

  // ===== 积分记录 =====
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.divider,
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
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
    marginBottom: 2,
  },
  recordTag: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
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
    color: c.success,
  },
  recordAmountOut: {
    color: c.danger,
  },
  recordTime: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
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
    backgroundColor: c.card,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
  rulesText: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 16,
  },

  // ===== 规则 Modal =====
  rulesModalMask: {
    flex: 1,
    backgroundColor: c.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  rulesModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: c.card,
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
    color: c.textPrimary,
  },
  rulesModalClose: {
    marginLeft: 'auto',
    fontSize: 22,
    color: c.textTertiary,
    paddingHorizontal: spacing.xs,
  },
  rulesModalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.divider,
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
    color: c.textPrimary,
    marginBottom: 2,
  },
  rulesModalItemDesc: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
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
    color: c.textSecondary,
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
    backgroundColor: c.tints.green,
    borderLeftWidth: 3,
    borderLeftColor: c.success,
  },
  redeemTipEmoji: {
    fontSize: 26,
    marginRight: spacing.sm,
  },
  redeemTipText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: c.successText,
    fontWeight: fontWeight.medium,
  },
  redeemRuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: c.cardAlt,
  },
  redeemRuleBtnText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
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
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
    ...shadow.light,
  },
  productIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.cardAlt,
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
    color: c.textPrimary,
    marginBottom: spacing.xxs,
    textAlign: 'center',
  },
  productCost: {
    fontSize: fontSize.sm,
    color: c.brand,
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
    backgroundColor: c.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: c.card,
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
    color: c.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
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
    backgroundColor: c.card,
    borderRadius: radius.card,
    ...shadow.light,
  },
  redeemHistoryTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  redeemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.divider,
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
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  redeemRowTime: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginTop: 2,
  },
  redeemRowCost: {
    fontSize: fontSize.md,
    color: c.danger,
    fontWeight: fontWeight.bold,
  },
});

export const usePointsStyles = createThemedStyles(makeStyles);
