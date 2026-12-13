import { StyleSheet } from 'react-native';
import { spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { boxShadowOf } from '@/styles/shadow';
import { space } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: space.page,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },

  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: space.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 2.5,
    borderColor: space.glow,
    boxShadow: boxShadowOf({ blur: 12, color: space.glow, opacity: 0.4 }),
  },
  avatarEmoji: {
    fontSize: 26,
  },
  greetingText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: space.textPrimary,
    marginBottom: 4,
  },
  greetingMeta: {
    fontSize: fontSize.sm,
    color: space.textSecondary,
    fontWeight: fontWeight.medium,
  },
  proactiveHint: {
    fontSize: fontSize.sm,
    color: space.orange,
    fontWeight: fontWeight.medium,
    marginTop: 4,
  },

  // 电量预警条
  batteryAlertBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.card,
    backgroundColor: space.cardAlt,
    borderLeftWidth: 4,
  },
  batteryAlertBarWarn: {
    backgroundColor: c.warningTint,
    borderLeftColor: c.warning,
  },
  batteryAlertBarDanger: {
    backgroundColor: c.dangerTint,
    borderLeftColor: c.danger,
  },
  batteryAlertEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  batteryAlertText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: space.textPrimary,
    fontWeight: fontWeight.medium,
  },
  batteryAlertArrow: {
    fontSize: 22,
    color: space.textTertiary,
    marginLeft: 4,
  },

  // 习惯星图下方提示
  orbitHintWrap: {
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  orbitHintLine1: {
    fontSize: 12,
    color: space.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  orbitHintLine2: {
    fontSize: 12,
    color: space.textSecondary,
    textAlign: 'center',
  },
  orbitHintHighlight: {
    color: space.glow,
    fontWeight: fontWeight.bold,
  },

  // AI 寄语
  aiGreetingCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: space.cardAlt,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderColor: space.border,
    boxShadow: boxShadowOf({ blur: 14, color: space.glow, opacity: 0.3 }),
    elevation: 8,
  },
  aiGreetingIcon: {
    fontSize: 28,
    marginRight: spacing.sm,
    marginTop: 2,
  },
  aiGreetingContent: {
    flex: 1,
  },
  aiGreetingTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: space.orange,
    marginBottom: 4,
  },
  aiGreetingText: {
    fontSize: fontSize.sm,
    color: space.textSecondary,
    lineHeight: 20,
  },

  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: space.textPrimary,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionCard: {
    backgroundColor: space.card,
    borderRadius: radius.card,
    padding: spacing.md,
  },

  // 童言无忌
  quotesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quotesMore: {
    fontSize: 13,
    color: space.orange,
    fontWeight: '600',
  },
  chatCard: {
    backgroundColor: space.cardAlt,
    borderRadius: radius.card,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.md + 2,
    ...shadow.light,
  },
  favoritesBox: {
    paddingBottom: 8,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: space.divider,
  },
  favoriteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: space.cardAlt,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  favoriteEmoji: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 1,
  },
  favoriteContent: {
    flex: 1,
    fontSize: 14,
    color: space.orange,
    lineHeight: 20,
    fontWeight: '500',
  },
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  bubbleRowKid: {
    justifyContent: 'flex-start',
  },
  bubbleRowAi: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 4,
  },
  bubbleKid: {
    backgroundColor: c.tints.sky,
    borderBottomLeftRadius: 6,
  },
  bubbleAi: {
    backgroundColor: c.tints.amber,
    borderBottomRightRadius: 6,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 22,
  },
  bubbleTextKid: {
    color: c.infoText,
  },
  bubbleTextAi: {
    color: c.brandText,
  },
  chatEmpty: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  chatEmptyEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  chatEmptyText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: space.textPrimary,
    marginBottom: 4,
  },
  chatEmptySub: {
    fontSize: fontSize.xs,
    color: space.textSecondary,
  },
  chatEmptyBtn: {
    marginTop: spacing.md,
    backgroundColor: c.brand,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  chatEmptyBtnText: {
    color: c.textInverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  viewMoreBtn: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: space.divider,
  },
  viewMoreText: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },

  // 情绪
  emotionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: space.cardAlt,
    borderRadius: radius.card,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.md,
    ...shadow.light,
  },
  emotionCardEmpty: {
    backgroundColor: space.cardAlt,
    borderLeftWidth: 4,
    borderLeftColor: space.orange,
  },
  emotionCardFilled: {
    backgroundColor: space.cardAlt,
    borderLeftWidth: 4,
    borderLeftColor: c.brand,
  },
  emotionEmoji: {
    fontSize: 44,
    marginRight: spacing.md,
  },
  emotionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: space.textPrimary,
  },
  emotionDesc: {
    fontSize: fontSize.sm,
    color: space.textSecondary,
    marginTop: 4,
  },
  emotionArrow: {
    fontSize: 24,
    color: space.textTertiary,
  },

  // 今天的小惊喜
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: space.divider,
  },
  todoIcon: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  todoTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: space.textPrimary,
  },
  todoTime: {
    fontSize: fontSize.xs,
    color: space.textSecondary,
    marginTop: 2,
  },
  todoRemindBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: space.card,
    borderWidth: 1,
    borderColor: space.border,
  },
  todoRemindBtnText: {
    fontSize: fontSize.xs,
    color: space.textSecondary,
    fontWeight: fontWeight.medium,
  },
  todoRemindBtnActive: {
    backgroundColor: c.warmSoft,
    borderColor: c.warning,
  },
  todoRemindBtnTextActive: {
    color: c.warning,
    fontWeight: fontWeight.semibold,
  },
  expandBtn: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.xs,
  },
  expandText: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },
  emptyTodo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  emptyTodoEmoji: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  emptyTodoText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: space.textSecondary,
  },
  celebrateCard: {
    backgroundColor: c.warmSurface,
    borderWidth: 2,
    borderColor: c.warmBorder,
    borderRadius: radius.card,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  celebrateEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  celebrateTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.bold,
    color: c.warningText,
    textAlign: 'center',
    marginBottom: 4,
  },
  celebrateSub: {
    fontSize: fontSize.sm,
    color: space.textSecondary,
    textAlign: 'center',
  },
});

export const useHomeStyles = createThemedStyles(makeStyles);
