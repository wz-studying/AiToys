/**
 * Chat - 视觉样式（统一温暖 / 圆角 / iOS 蓝主色）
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

// ===== 列表页 =====
export const listStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: palette.bg.card,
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
    color: palette.text.primary,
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
    color: palette.text.primary,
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
    backgroundColor: palette.bg.subtle,
  },
  filterBtnActive: {
    backgroundColor: palette.primary,
  },
  filterBtnIcon: {
    fontSize: 20,
  },
  filterBtnActiveText: {
    color: palette.text.inverse,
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
    color: palette.text.secondary,
    textAlign: 'center',
  },

  // ===== 对话预览卡（最新一条气泡） =====
  previewCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: palette.bg.card,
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
    backgroundColor: '#E3F2FD',
    borderBottomLeftRadius: 4,
  },
  bubbleUserText: {
    fontSize: fontSize.sm,
    color: '#0D47A1',
    lineHeight: 20,
  },
  bubbleAssistant: {
    backgroundColor: palette.brandLight,
    borderBottomRightRadius: 4,
  },
  bubbleAssistantText: {
    fontSize: fontSize.sm,
    color: palette.brand,
    lineHeight: 20,
  },
  previewFooter: {
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.bg.subtle,
  },
  previewLink: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },

  // ===== 对话预览（最新一条 user + assistant 气泡） =====
  previewCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 6,
  },
  bubbleRowLeft: {
    justifyContent: 'flex-start',
  },
  bubbleRowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '75%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 16,
  },
  bubbleUser: {
    backgroundColor: '#DCEAFF',
    borderBottomLeftRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: '#FFE4D6',
    borderBottomRightRadius: 4,
  },
  bubbleUserText: {
    color: '#1E40AF',
    fontSize: fontSize.base,
    lineHeight: 22,
  },
  bubbleAssistantText: {
    color: '#9A3412',
    fontSize: fontSize.base,
    lineHeight: 22,
  },
  bubbleAvatar: {
    fontSize: 22,
    marginHorizontal: 6,
  },
  previewFooter: {
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  previewLink: {
    fontSize: fontSize.sm,
    color: palette.brand,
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
    color: palette.text.secondary,
  },
  filterClear: {
    fontSize: fontSize.sm,
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },

  // 列表
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
});

export const sessionCardStyles = StyleSheet.create({
  card: {
    backgroundColor: palette.bg.card,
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
    color: palette.text.primary,
  },
  titleUntitled: {
    color: palette.text.tertiary ?? '#9AA3B2',
    fontStyle: 'italic',
    fontWeight: fontWeight.normal,
  },
  renameHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary ?? '#9AA3B2',
    marginHorizontal: spacing.xs,
  },
  arrow: {
    fontSize: fontSize.lg,
    color: palette.text.tertiary,
    marginLeft: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginRight: spacing.md,
  },
  metaIcon: {
    fontSize: fontSize.sm,
    marginRight: 4,
  },
  audioDot: {
    fontSize: fontSize.sm,
    color: palette.brand,
    marginLeft: spacing.xs,
  },
  favDot: {
    fontSize: fontSize.sm,
    marginLeft: spacing.xs,
  },
  previewText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 20,
    marginTop: 2,
  },
});

// ===== 分组标题 =====
export const sectionHeaderStyles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    backgroundColor: palette.bg.page,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.secondary,
  },
  count: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginLeft: spacing.xs,
  },
  emptyHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginLeft: spacing.sm,
  },
});

// ===== 详情页 =====
export const detailStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: palette.bg.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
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
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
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
    color: palette.text.tertiary ?? '#9AA3B2',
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
    color: palette.primary,
  },

  // 全屏 Loading / Error
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.page,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: fontSize.md,
    color: palette.text.secondary,
  },
  errorEmoji: {
    fontSize: 56,
  },
  errorTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginTop: spacing.sm,
  },
  errorDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  retryBtn: {
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.button,
  },
  retryBtnText: {
    color: palette.text.inverse,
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
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },
  loadMoreEndText: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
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
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  emptyDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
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
    backgroundColor: palette.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.medium,
  },
  fabIcon: {
    fontSize: 22,
    color: palette.primary,
    fontWeight: fontWeight.bold,
  },

  // 底部操作栏
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border.light,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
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
    color: palette.primary,
    marginRight: spacing.xs,
  },
  footerProgressWrap: {
    flex: 1,
  },
  footerProgressBar: {
    height: 4,
    backgroundColor: palette.border.light,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  footerProgressFill: {
    height: 4,
    backgroundColor: palette.primary,
    borderRadius: 2,
  },
  footerDuration: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  exportBtn: {
    backgroundColor: palette.bg.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.button,
    marginLeft: spacing.sm,
  },
  exportBtnText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
});

// ===== 气泡 =====
export const bubbleStyles = StyleSheet.create({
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
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarUser: {
    backgroundColor: palette.primaryLight,
  },
  avatarAi: {
    backgroundColor: palette.brandLight,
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
    backgroundColor: palette.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: palette.bg.card,
    borderBottomLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border.default,
    ...shadow.light,
  },
  bubbleText: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  bubbleTextUser: {
    color: palette.text.inverse,
  },
  bubbleTextAi: {
    color: palette.text.primary,
  },
  timeText: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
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
    color: palette.text.tertiary,
  },
});

// ===== 日期分隔线 =====
export const separatorStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border.default,
    marginHorizontal: spacing.sm,
  },
  label: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    backgroundColor: palette.bg.page,
    paddingHorizontal: spacing.sm,
  },
});

// ===== 音频 =====
export const audioStyles = StyleSheet.create({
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
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  playBtnAi: {
    backgroundColor: palette.primaryLight,
  },
  playIcon: {
    fontSize: 14,
    color: palette.text.inverse,
    fontWeight: fontWeight.bold,
  },
  playIconAi: {
    color: palette.primary,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: spacing.xs,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  barAi: {
    backgroundColor: palette.border.default,
  },
  barFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.text.inverse,
  },
  barFillAi: {
    backgroundColor: palette.primary,
  },
  duration: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.85)',
    minWidth: 36,
    textAlign: 'right',
  },
  durationAi: {
    color: palette.text.secondary,
  },
});

// ===== SessionCard 骨架屏 / 列表骨架 =====
export const skeletonStyles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
});
