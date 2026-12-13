
import { StyleSheet, Platform } from 'react-native';
import {
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import { space } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  /* 容器 */
  container: {
    flex: 1,
    // 星空底不跟随主题，习惯页固定深空背景
    backgroundColor: space.page,
    ...(Platform.OS === 'web'
      ? ({ backgroundImage: space.gradientOverlay } as any)
      : {}),
  },

  /* 顶部右侧操作区容器（📅 + ➕） */
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  /* 顶部图标按钮（透明 + emoji） */
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconBtnText: {
    fontSize: 20,
    lineHeight: 24,
  },
  /* 顶部 ➕ 按钮（自定义任务） */
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: c.textInverse,
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '300',
  },

  /* ===== 顶部 Tabs ===== */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    position: 'relative',
  },
  tabLabel: {
    fontSize: fontSize.base,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },
  tabLabelActive: {
    color: space.highlight,
    fontWeight: fontWeight.semibold,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: '25%',
    right: '25%',
    height: 3,
    borderRadius: 2,
    backgroundColor: space.highlight,
  },

  /* ===== 通用 Section ===== */
  section: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },

  /* ===== 今日打卡：进度条 ===== */
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  dateText: {
    fontSize: fontSize.md,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },
  progressCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
    ...shadow.light,
  },
  statEmoji: {
    fontSize: 22,
    marginBottom: 6,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: fontWeight.bold,
    color: c.brand,
    marginBottom: 2,
  },
  statUnit: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    marginTop: 2,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },

  // ===== 本周完成率 · 进度环 + 变化徽章 =====
  statRingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 4,
  },
  changeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 38,
    alignItems: 'center',
  },
  changeBadgeImprove: {
    backgroundColor: c.successTint,
    borderWidth: 1,
    borderColor: c.success,
  },
  changeBadgeSame: {
    backgroundColor: c.cardAlt,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  changeBadgeDecline: {
    backgroundColor: c.brandTint,
    borderWidth: 1,
    borderColor: c.brand,
  },
  changeBadgeText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    lineHeight: 14,
  },
  encourageRow: {
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    alignItems: 'center',
  },
  encourageText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
  // ===== 今日心情行（融入习惯页） =====
  emotionBanner: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.card,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadow.light,
  },
  emotionBannerEmpty: {
    backgroundColor: c.warmSoft,
    borderLeftWidth: 3,
    borderLeftColor: c.warning,
  },
  emotionBannerFilled: {
    backgroundColor: c.warmSoft,
    borderLeftWidth: 3,
    borderLeftColor: c.brand,
  },
  emotionEmoji: {
    fontSize: 32,
    marginRight: spacing.md,
  },
  emotionBannerInfo: {
    flex: 1,
  },
  emotionBannerTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: c.textPrimary,
  },
  emotionBannerSub: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    marginTop: 2,
  },
  emotionRecordBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.chip,
    backgroundColor: c.brand,
  },
  emotionRecordBtnText: {
    color: c.textInverse,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressTextRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  progressNumber: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
    color: c.warning,
  },
  progressTotal: {
    fontSize: fontSize.base,
    color: c.textTertiary,
    fontWeight: fontWeight.regular,
  },
  progressLabel: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  progressPercent: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: c.brand,
  },
  progressBarOuter: {
    height: 10,
    borderRadius: 5,
    backgroundColor: c.cardAlt,
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: c.brand,
  },
  progressHint: {
    marginTop: spacing.xs,
    fontSize: fontSize.xs,
    color: c.textTertiary,
    textAlign: 'right',
  },

  /* ===== 任务项 ===== */
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  taskCardPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.88,
    ...shadow.light,
  },
  taskCardCompleted: {
    backgroundColor: c.warmSurface,
    borderWidth: 1,
    borderColor: c.warmBorder,
  },
  taskIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  taskIcon: {
    fontSize: 22,
  },
  taskBody: {
    flex: 1,
  },
  taskName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
  },
  taskEncourage: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginTop: 2,
  },
  taskReward: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.warningTint,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.chip,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  taskRewardText: {
    fontSize: fontSize.xs,
    color: c.warningText,
    fontWeight: fontWeight.semibold,
  },
  taskRight: {
    alignItems: 'flex-end',
    marginLeft: spacing.sm,
  },
  taskStatusDone: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskStatusDoneText: {
    fontSize: fontSize.xs,
    color: c.successText,
    marginLeft: 4,
  },
  taskStatusDoneTime: {
    fontSize: 11,
    color: c.textTertiary,
    marginTop: 2,
  },
  taskPendingText: {
    fontSize: fontSize.xs,
    color: c.brand,
    marginBottom: 4,
    fontWeight: fontWeight.medium,
  },
  taskCheckinBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: c.brand,
    ...shadow.light,
  },
  taskCheckinBtnText: {
    color: c.textInverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  /* ===== 日历 ===== */
  calendarCard: {
    marginHorizontal: spacing.md,
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  calendarNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarNavBtnText: {
    fontSize: 18,
    color: c.textPrimary,
  },
  calendarNavTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingVertical: spacing.xs,
  },
  weekdayCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },
  weekdayCellToday: {
    color: c.brand,
    fontWeight: fontWeight.semibold,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  dayNumber: {
    fontSize: fontSize.sm,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  dayNumberMuted: {
    color: c.textTertiary,
  },
  dayNumberToday: {
    color: c.brand,
    fontWeight: fontWeight.bold,
  },
  dayDot: {
    fontSize: 10,
    marginTop: 2,
  },
  dayTodayBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.brand,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.divider,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
    marginBottom: spacing.xxs,
  },
  legendDot: {
    fontSize: 12,
    marginRight: 4,
  },
  legendText: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
  },
  monthStats: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthStatsText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  monthStatsValue: {
    color: c.brand,
    fontWeight: fontWeight.semibold,
  },

  /* ===== 情绪 ===== */
  emotionTodayCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    backgroundColor: c.brandTint,
    ...shadow.light,
  },
  emotionCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emotionCardEmoji: {
    fontSize: 40,
    marginRight: spacing.md,
  },
  emotionCardInfo: {
    flex: 1,
  },
  emotionCardLabel: {
    fontSize: fontSize.md,
    color: c.textPrimary,
    fontWeight: fontWeight.semibold,
  },
  emotionCardNote: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginTop: 2,
    lineHeight: 20,
  },
  emotionCardTime: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginTop: 4,
  },
  emotionNoToday: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
  },
  emotionNoTodayEmoji: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  emotionNoTodayText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  recordEmotionBtn: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: c.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.brand,
  },
  recordEmotionBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginLeft: 6,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: c.card,
    marginHorizontal: spacing.md,
    marginBottom: 1,
  },
  historyItemToday: {
    backgroundColor: c.warmSoft,
  },
  historyItemFirst: {
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  historyItemLast: {
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    marginBottom: spacing.md,
  },
  historyEmoji: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  historyInfo: {
    flex: 1,
  },
  historyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyLabel: {
    fontSize: fontSize.base,
    color: c.textPrimary,
    fontWeight: fontWeight.semibold,
  },
  historyDate: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
  },
  historyChevron: {
    fontSize: 18,
    color: c.textTertiary,
    marginLeft: 6,
    lineHeight: 18,
  },
  historyNote: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  historyTodayBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: c.warning,
  },
  historyTodayBadgeText: {
    fontSize: 10,
    color: c.textInverse,
    fontWeight: '600',
  },

  /* ===== Modal ===== */
  modalBackdrop: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.segmentBg,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  emotionOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  emotionOption: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: c.cardAlt,
    minWidth: 60,
  },
  emotionOptionSelected: {
    borderColor: c.brand,
    backgroundColor: c.brandTint,
  },
  emotionOptionEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  emotionOptionLabel: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
  },
  emotionOptionLabelSelected: {
    color: c.brand,
    fontWeight: fontWeight.semibold,
  },
  emotionNoteInput: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.input,
    padding: spacing.sm,
    fontSize: fontSize.base,
    color: c.textPrimary,
    minHeight: 72,
    backgroundColor: c.cardAlt,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.button,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  modalCancelBtnText: {
    color: c.textSecondary,
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  modalSubmitBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.button,
    backgroundColor: c.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  modalSubmitBtnDisabled: {
    backgroundColor: c.segmentBg,
  },
  modalSubmitBtnText: {
    color: c.textInverse,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },

  /* ===== Day Detail ===== */
  dayDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  dayDetailBack: {
    fontSize: 24,
    color: c.textPrimary,
    paddingHorizontal: 4,
  },
  dayDetailTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginLeft: spacing.xs,
  },
  dayDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
  },
  dayDetailName: {
    flex: 1,
    fontSize: fontSize.base,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  dayDetailStatus: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginLeft: spacing.sm,
  },
  dayDetailStatusDone: {
    color: c.success,
  },
  dayDetailStatusMissed: {
    color: c.danger,
  },
  dayDetailStatusPending: {
    color: c.warning,
  },
  dayDetailStatusTime: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginLeft: 6,
  },
  emotionCardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: c.brandTint,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  // 从预警页跳转时显示的底部提示条
  fromAlertHint: {
    backgroundColor: c.brandTint,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.divider,
  },
  fromAlertHintText: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
  },

  // ===== 积分展示区（从原 Points Tab 移入） =====
  pointsCard: {
    marginHorizontal: spacing.md,
    marginBottom: 80, // 留出 FAB 空间
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  pointsHeader: {
    marginBottom: spacing.sm,
  },
  pointsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
  },
  pointsTagsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  pointsTag: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.small,
    alignItems: 'center',
  },
  pointsTagAvailable: {
    backgroundColor: c.tints.amber, // 浅橙
  },
  pointsTagUsed: {
    backgroundColor: c.cardAlt, // 灰色
  },
  pointsTagRedeem: {
    backgroundColor: c.tints.green, // 浅绿
  },
  pointsTagLabel: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    marginBottom: 2,
  },
  pointsTagValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
  },
  pointsChartWrap: {
    marginBottom: spacing.sm,
  },
  pointsSectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: c.textSecondary,
    marginBottom: spacing.sm,
  },
  pointsRuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: c.cardAlt,
  },
  pointsRuleBtnText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },

  // ===== 积分按钮行（商城 + 规则 并排） =====
  pointsActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  pointsActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  pointsActionBtnPrimary: {
    backgroundColor: c.brand,
    ...shadow.light,
  },
  pointsActionBtnPrimaryText: {
    fontSize: fontSize.sm,
    color: c.textInverse,
    fontWeight: fontWeight.bold,
  },
  pointsActionBtnGhost: {
    backgroundColor: c.cardAlt,
  },
  pointsActionBtnGhostText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },

  // ===== 浮动按钮（右下角） =====
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.brand,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.light,
  },
  fabEmoji: {
    fontSize: 28,
  },

  // ===== 积分规则 Modal =====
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
});

export const useHabitStyles = createThemedStyles(makeStyles);
