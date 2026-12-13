/**
 * Chat - 视觉样式（统一温暖 / 圆角 / iOS 蓝主色）
 */

import { StyleSheet, Platform } from 'react-native';
import { boxShadowOf } from '@/styles/shadow';
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

// ===== 列表页 =====
const makeListStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: c.card,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  backBtnText: {
    fontSize: 24,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  headerTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
  },
  headerTitleEmoji: {
    fontSize: 22,
    marginRight: spacing.xs,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.cardAlt,
  },
  filterBtnActive: {
    backgroundColor: c.brand,
  },
  filterBtnIcon: {
    fontSize: 20,
  },
  filterBtnActiveText: {
    color: c.textInverse,
  },

  // 顶部情感化文案（替代三卡统计）
  warmHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  warmHeaderText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: c.textSecondary,
    textAlign: 'center',
  },

  // ===== 对话预览卡（最新一条气泡） =====
  previewCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: c.card,
    borderRadius: radius.card,
    ...shadow.light,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: spacing.sm,
  },
  bubbleRowLeft: {
    justifyContent: 'flex-start',
  },
  bubbleRowRight: {
    justifyContent: 'flex-end',
  },
  bubbleAvatar: {
    fontSize: 20,
    marginHorizontal: 6,
  },
  bubble: {
    maxWidth: '70%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  bubbleUser: {
    backgroundColor: c.infoTint,
    borderBottomLeftRadius: 4,
  },
  bubbleUserText: {
    fontSize: fontSize.sm,
    color: c.textPrimary,
    lineHeight: 20,
  },
  bubbleAssistant: {
    backgroundColor: c.brandTint,
    borderBottomRightRadius: 4,
  },
  bubbleAssistantText: {
    fontSize: fontSize.sm,
    color: c.brand,
    lineHeight: 20,
  },
  previewFooter: {
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.cardAlt,
  },
  previewLink: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },

  // 筛选条
  filterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  filterStripText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  filterClear: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },

  // 列表
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
});

const makeSessionCardStyles = (c: SemanticColors) => StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
  },
  titleUntitled: {
    color: c.textTertiary ?? c.textTertiary,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
  },
  renameHint: {
    fontSize: fontSize.xs,
    color: c.textTertiary ?? c.textTertiary,
    marginHorizontal: spacing.xs,
  },
  arrow: {
    fontSize: fontSize.lg,
    color: c.textTertiary,
    marginLeft: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginRight: spacing.md,
  },
  metaIcon: {
    fontSize: fontSize.sm,
    marginRight: 4,
  },
  audioDot: {
    fontSize: fontSize.sm,
    color: c.brand,
    marginLeft: spacing.xs,
  },
  favDot: {
    fontSize: fontSize.sm,
    marginLeft: spacing.xs,
  },
  previewText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    lineHeight: 20,
    marginTop: 2,
  },
});

// ===== 分组标题 =====
const makeSectionHeaderStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    backgroundColor: c.page,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: c.textSecondary,
  },
  count: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginLeft: spacing.xs,
  },
  emptyHint: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginLeft: spacing.sm,
  },
});

// ===== 详情页 =====
const makeDetailStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: c.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.divider,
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
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginHorizontal: spacing.xs,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
    borderRadius: 8,
  },
  titleUntitled: {
    color: c.textTertiary ?? c.textTertiary,
    fontStyle: 'italic',
  },
  titleEditIcon: {
    fontSize: 12,
    marginLeft: 4,
    opacity: 0.6,
  },
  playAllBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playAllIcon: {
    fontSize: 20,
    color: c.brand,
  },

  // 全屏 Loading / Error
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.page,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: fontSize.md,
    color: c.textSecondary,
  },
  errorEmoji: {
    fontSize: 56,
  },
  errorTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginTop: spacing.sm,
  },
  errorDesc: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  retryBtn: {
    backgroundColor: c.brand,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.button,
  },
  retryBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  // 顶部"加载更早"提示
  loadMoreTop: {
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreTopText: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },
  loadMoreEndText: {
    fontSize: fontSize.sm,
    color: c.textTertiary,
  },

  // 空态
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.huge,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyDesc: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
  },

  // 列表 padding
  list: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },

  // 悬浮"回到最新"按钮
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: 96,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.medium,
  },
  fabIcon: {
    fontSize: 22,
    color: c.brand,
    fontWeight: fontWeight.bold,
  },

  // 底部操作栏
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
    ...Platform.select({
      ios: {
        boxShadow: boxShadowOf({ y: -2, blur: 8, color: c.textPrimary, opacity: 0.06 }),
      },
      default: {
        elevation: 8,
      },
    }),
  },
  footerPlay: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  footerPlayIcon: {
    fontSize: 18,
    color: c.brand,
    marginRight: spacing.xs,
  },
  footerProgressWrap: {
    flex: 1,
  },
  footerProgressBar: {
    height: 4,
    backgroundColor: c.divider,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  footerProgressFill: {
    height: 4,
    backgroundColor: c.brand,
    borderRadius: 2,
  },
  footerDuration: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
  },
  exportBtn: {
    backgroundColor: c.cardAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.button,
    marginLeft: spacing.sm,
  },
  exportBtnText: {
    fontSize: fontSize.sm,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
});

// ===== 气泡 =====
const makeBubbleStyles = (c: SemanticColors) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xs,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowAi: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarUser: {
    backgroundColor: c.brandTint,
  },
  avatarAi: {
    backgroundColor: c.brandTint,
  },
  avatarText: {
    fontSize: 18,
  },
  bubbleWrap: {
    maxWidth: '76%',
    marginHorizontal: spacing.xs,
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
  },
  bubbleUser: {
    backgroundColor: c.brand,
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: c.card,
    borderBottomLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    ...shadow.light,
  },
  bubbleText: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  bubbleTextUser: {
    color: c.textInverse,
  },
  bubbleTextAi: {
    color: c.textPrimary,
  },
  timeText: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    marginTop: 4,
    textAlign: 'right',
  },
  timeTextAi: {
    textAlign: 'left',
  },
  // ===== 收藏按钮（任务规范：童言无忌 ❤️ 标记）=====
  heartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
    gap: 4,
  },
  heartRowAi: {
    justifyContent: 'flex-start',
  },
  heartBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  heartText: {
    fontSize: 13,
  },
  heartHint: {
    fontSize: 10,
    color: c.textTertiary,
  },
});

// ===== 日期分隔线 =====
const makeSeparatorStyles = (c: SemanticColors) => StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.border,
    marginHorizontal: spacing.sm,
  },
  label: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    backgroundColor: c.page,
    paddingHorizontal: spacing.sm,
  },
});

// ===== 音频 =====
const makeAudioStyles = (c: SemanticColors) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 160,
    marginTop: spacing.xs,
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  playBtnUser: {
    backgroundColor: c.brandGlassStrong,
  },
  playBtnAi: {
    backgroundColor: c.brandTint,
  },
  playIcon: {
    fontSize: 14,
    color: c.textInverse,
    fontWeight: fontWeight.bold,
  },
  playIconAi: {
    color: c.brand,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: spacing.xs,
    overflow: 'hidden',
    backgroundColor: c.brandGlassStrong,
  },
  barAi: {
    backgroundColor: c.border,
  },
  barFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: c.textInverse,
  },
  barFillAi: {
    backgroundColor: c.brand,
  },
  duration: {
    fontSize: fontSize.xs,
    color: c.textOnBrandMuted,
    minWidth: 36,
    textAlign: 'right',
  },
  durationAi: {
    color: c.textSecondary,
  },
});

// ===== SessionCard 骨架屏 / 列表骨架 =====
const makeSkeletonStyles = (c: SemanticColors) => StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
});

// 页面按需取用；明暗切换时整体重算
export const useListStyles = createThemedStyles(makeListStyles);
export const useSessionCardStyles = createThemedStyles(makeSessionCardStyles);
export const useSectionHeaderStyles = createThemedStyles(makeSectionHeaderStyles);
export const useDetailStyles = createThemedStyles(makeDetailStyles);
export const useBubbleStyles = createThemedStyles(makeBubbleStyles);
export const useSeparatorStyles = createThemedStyles(makeSeparatorStyles);
export const useAudioStyles = createThemedStyles(makeAudioStyles);
export const useSkeletonStyles = createThemedStyles(makeSkeletonStyles);
