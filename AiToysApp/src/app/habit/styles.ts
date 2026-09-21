/**
 * Habit 页面共享样式表
 *
 * 设计原则：
 * - 主色温暖橙（palette.brand）— 儿童陪伴场景
 * - 卡片圆角 16px，柔和阴影
 * - 字体清晰、层级分明
 * - 状态色：完成=success；部分=warning；未完成=danger；未到=neutral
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

/** 状态配色（用于日历） */
export const STATUS_COLOR = {
  completed: palette.success,
  partial: palette.warning,
  missed: palette.danger,
  pending: palette.warning,
  future: palette.gray[300],
} as const;

/** 状态点对应 emoji（用于日历小圆点） */
export const STATUS_DOT = {
  completed: '🟢',
  partial: '🟡',
  missed: '🔴',
  pending: '🟡',
  future: '⚪',
} as const;

export const habitStyles = StyleSheet.create({
  /* 容器 */
  container: {
    flex: 1,
    // 深蓝紫星空渐变背景（按参考图：#181b38 → #242b4f）
    // Web 走径向渐变模拟太空氛围；Native 用浅一档蓝紫底色 + 顶部紫红高光
    backgroundColor: '#242b4f',
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'radial-gradient(ellipse at 25% 0%, rgba(129,140,248,0.30) 0%, rgba(99,102,241,0.18) 28%, rgba(36,43,79,1) 60%, #181b38 100%)',
        } as any)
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
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '300',
  },

  /* ===== 顶部 Tabs ===== */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    position: 'relative',
  },
  tabLabel: {
    fontSize: fontSize.base,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  tabLabelActive: {
    color: '#7DD3FC',
    fontWeight: fontWeight.semibold,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: '25%',
    right: '25%',
    height: 3,
    borderRadius: 2,
    backgroundColor: '#7DD3FC',
  },

  /* ===== 通用 Section ===== */
  section: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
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
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  progressCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  // ===== 顶部统计概览 3 卡片（本月坚持 / 本周完成率 / 连续打卡） =====
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: palette.bg.card,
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
    color: palette.brand,
    marginBottom: 2,
  },
  statUnit: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 2,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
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
    backgroundColor: 'rgba(52, 199, 89, 0.15)',
    borderWidth: 1,
    borderColor: '#34C759',
  },
  changeBadgeSame: {
    backgroundColor: 'rgba(142, 142, 147, 0.10)',
    borderWidth: 1,
    borderColor: '#C7C7CC',
  },
  changeBadgeDecline: {
    backgroundColor: 'rgba(255, 138, 101, 0.15)',
    borderWidth: 1,
    borderColor: '#FF8A65',
  },
  changeBadgeText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    lineHeight: 14,
  },
  // 默认 changeBadgeText 跟随父级 color，improve/same/decline 文字色用专用色
  // （用内联 style 注入更稳）
  // ===== 激励文案（任务规范 #4） =====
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
    backgroundColor: '#FFF7E8',
    borderLeftWidth: 3,
    borderLeftColor: palette.warning,
  },
  emotionBannerFilled: {
    backgroundColor: '#FFFBF1',
    borderLeftWidth: 3,
    borderLeftColor: palette.brand,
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
    color: palette.text.primary,
  },
  emotionBannerSub: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 2,
  },
  emotionRecordBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.chip,
    backgroundColor: palette.brand,
  },
  emotionRecordBtnText: {
    color: palette.white,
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
    color: '#FBBF24',
  },
  progressTotal: {
    fontSize: fontSize.base,
    color: palette.text.tertiary,
    fontWeight: fontWeight.regular,
  },
  progressLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  progressPercent: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.brand,
  },
  progressBarOuter: {
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.bg.subtle,
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: palette.brand,
  },
  progressHint: {
    marginTop: spacing.xs,
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'right',
  },

  /* ===== 任务项 ===== */
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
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
    backgroundColor: '#FFFBF0', // 暖金色背景，完成感
    borderWidth: 1,
    borderColor: '#FFE0A0',
  },
  taskIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.brandLight,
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
    color: palette.text.primary,
  },
  taskEncourage: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  taskReward: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warningLight,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.chip,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  taskRewardText: {
    fontSize: fontSize.xs,
    color: palette.warningDark,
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
    color: palette.successDark,
    marginLeft: 4,
  },
  taskStatusDoneTime: {
    fontSize: 11,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  taskPendingText: {
    fontSize: fontSize.xs,
    color: palette.brand,
    marginBottom: 4,
    fontWeight: fontWeight.medium,
  },
  taskCheckinBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.brand,
    ...shadow.light,
  },
  taskCheckinBtnText: {
    color: palette.white,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  /* ===== 日历 ===== */
  calendarCard: {
    marginHorizontal: spacing.md,
    backgroundColor: palette.bg.card,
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
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarNavBtnText: {
    fontSize: 18,
    color: palette.text.primary,
  },
  calendarNavTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingVertical: spacing.xs,
  },
  weekdayCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  weekdayCellToday: {
    color: palette.brand,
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
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  dayNumberMuted: {
    color: palette.text.tertiary,
  },
  dayNumberToday: {
    color: palette.brand,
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
    backgroundColor: palette.brand,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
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
    color: palette.text.secondary,
  },
  monthStats: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthStatsText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  monthStatsValue: {
    color: palette.brand,
    fontWeight: fontWeight.semibold,
  },

  /* ===== 情绪 ===== */
  emotionTodayCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    backgroundColor: palette.brandLight,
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
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
  },
  emotionCardNote: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 2,
    lineHeight: 20,
  },
  emotionCardTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 4,
  },
  emotionNoToday: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
  },
  emotionNoTodayEmoji: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  emotionNoTodayText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  recordEmotionBtn: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: palette.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.brand,
  },
  recordEmotionBtnText: {
    color: palette.white,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginLeft: 6,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    marginHorizontal: spacing.md,
    marginBottom: 1,
  },
  historyItemToday: {
    backgroundColor: '#FFF6E5',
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
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
  },
  historyDate: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  historyChevron: {
    fontSize: 18,
    color: palette.text.tertiary,
    marginLeft: 6,
    lineHeight: 18,
  },
  historyNote: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 4,
    lineHeight: 18,
  },
  historyTodayBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#FFB74D',
  },
  historyTodayBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  /* ===== Modal ===== */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: palette.bg.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.gray[300],
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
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
    backgroundColor: palette.bg.subtle,
    minWidth: 60,
  },
  emotionOptionSelected: {
    borderColor: palette.brand,
    backgroundColor: palette.brandLight,
  },
  emotionOptionEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  emotionOptionLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  emotionOptionLabelSelected: {
    color: palette.brand,
    fontWeight: fontWeight.semibold,
  },
  emotionNoteInput: {
    borderWidth: 1,
    borderColor: palette.border.default,
    borderRadius: radius.input,
    padding: spacing.sm,
    fontSize: fontSize.base,
    color: palette.text.primary,
    minHeight: 72,
    backgroundColor: palette.bg.subtle,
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
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  modalCancelBtnText: {
    color: palette.text.secondary,
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  modalSubmitBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.button,
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  modalSubmitBtnDisabled: {
    backgroundColor: palette.gray[300],
  },
  modalSubmitBtnText: {
    color: palette.white,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },

  /* ===== Day Detail ===== */
  dayDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  dayDetailBack: {
    fontSize: 24,
    color: palette.text.primary,
    paddingHorizontal: 4,
  },
  dayDetailTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginLeft: spacing.xs,
  },
  dayDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
  },
  dayDetailName: {
    flex: 1,
    fontSize: fontSize.base,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  dayDetailStatus: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginLeft: spacing.sm,
  },
  dayDetailStatusDone: {
    color: palette.success,
  },
  dayDetailStatusMissed: {
    color: palette.danger,
  },
  dayDetailStatusPending: {
    color: palette.warning,
  },
  dayDetailStatusTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginLeft: 6,
  },
  emotionCardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: palette.brandLight,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  // 从预警页跳转时显示的底部提示条
  fromAlertHint: {
    backgroundColor: palette.brandLight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  fromAlertHintText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    textAlign: 'center',
  },

  // ===== 积分展示区（从原 Points Tab 移入） =====
  pointsCard: {
    marginHorizontal: spacing.md,
    marginBottom: 80, // 留出 FAB 空间
    backgroundColor: palette.bg.card,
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
    color: palette.text.primary,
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
    backgroundColor: '#FFF3E0', // 浅橙
  },
  pointsTagUsed: {
    backgroundColor: palette.bg.subtle, // 灰色
  },
  pointsTagRedeem: {
    backgroundColor: '#E8F5E9', // 浅绿
  },
  pointsTagLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginBottom: 2,
  },
  pointsTagValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  pointsChartWrap: {
    marginBottom: spacing.sm,
  },
  pointsSectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: palette.text.secondary,
    marginBottom: spacing.sm,
  },
  pointsRuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: palette.bg.subtle,
  },
  pointsRuleBtnText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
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
    backgroundColor: palette.brand,
    ...shadow.light,
  },
  pointsActionBtnPrimaryText: {
    fontSize: fontSize.sm,
    color: palette.text.inverse,
    fontWeight: fontWeight.bold,
  },
  pointsActionBtnGhost: {
    backgroundColor: palette.bg.subtle,
  },
  pointsActionBtnGhostText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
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
    backgroundColor: palette.brand,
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
});

/** Web 端特殊样式补丁（阴影 / 居中） */
export const webFixStyles = {
  shadowContainer: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(255,138,101,0.10)' } as any,
    default: {},
  }),
};
