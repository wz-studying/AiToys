import { StyleSheet } from 'react-native';
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

// 明暗共用一份结构，色值全部来自语义 token
export function makeProfileStyles(c: SemanticColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.page },
    scrollContent: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },

    // 顶部标题栏
    topBar: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
      backgroundColor: c.headerBg,
      borderBottomLeftRadius: radius.large,
      borderBottomRightRadius: radius.large,
    },
    topTitle: {
      fontSize: fontSize.display,
      fontWeight: fontWeight.bold,
      color: c.textInverse,
      marginBottom: spacing.xxs,
    },
    topSubtitle: {
      fontSize: fontSize.sm,
      color: c.textOnBrandMuted,
    },

    cardWrap: { marginBottom: spacing.lg },

    // 家庭卡片
    familyCard: {
      backgroundColor: c.card,
      borderRadius: radius.largeCard,
      padding: spacing.md,
      ...shadow.light,
    },
    familyTop: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    familyLeft: { flex: 1 },
    familyChildName: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 4,
    },
    familyStatusRow: { flexDirection: 'row', alignItems: 'center' },
    familyStatusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 6,
    },
    familyStatusText: { fontSize: fontSize.sm, color: c.textSecondary },
    familyAvatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
    },
    familyAvatarEmoji: { fontSize: 28 },
    familyEntries: { flexDirection: 'row', justifyContent: 'space-between' },
    familyEntry: { alignItems: 'center', flex: 1, paddingVertical: 8 },
    familyEntryIcon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    familyEntryEmoji: { fontSize: 22 },
    familyEntryLabel: {
      fontSize: fontSize.xs,
      color: c.textSecondary,
      fontWeight: fontWeight.medium,
    },

    // 小智今日表现
    livenessCard: {
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.lg,
      marginBottom: spacing.md,
      ...shadow.light,
    },
    livenessStats: { flexDirection: 'row', justifyContent: 'space-around' },
    livenessStatItem: { alignItems: 'center', flex: 1 },
    livenessStatIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xs,
    },
    livenessStatEmoji: { fontSize: 24 },
    livenessStatValue: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    livenessStatLabel: { fontSize: fontSize.xs, color: c.textSecondary },

    dialoguePreviewCard: {
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.lg,
      marginBottom: spacing.md,
      ...shadow.light,
    },
    dialoguePreviewHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    dialoguePreviewTitle: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
    },
    dialoguePreviewLink: { fontSize: fontSize.sm, color: c.brand },
    dialogueBubble: {
      backgroundColor: c.brandTint,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.sm,
    },
    dialogueBubbleAi: { backgroundColor: c.page },
    dialogueBubbleLabel: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: c.brandText,
      marginBottom: 4,
    },
    dialogueBubbleText: {
      fontSize: fontSize.sm,
      color: c.textPrimary,
      lineHeight: 20,
    },
    emotionalBanner: {
      backgroundColor: c.brandTint,
      borderRadius: radius.card,
      padding: spacing.md,
      alignItems: 'center',
    },
    emotionalText: {
      fontSize: fontSize.sm,
      color: c.brandText,
      textAlign: 'center',
    },

    // Section 通用
    section: { marginBottom: spacing.lg },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.sm,
    },
    sectionTitle: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
    },

    // 性格选择
    personalityGrid: { flexDirection: 'row', gap: spacing.sm },
    personalityCard: {
      flex: 1,
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.md,
      paddingTop: spacing.md + 4,
      alignItems: 'center',
      ...shadow.light,
      minHeight: 130,
    },
    personalityCardSelected: {
      flex: 1,
      backgroundColor: c.brandTint,
      borderRadius: radius.large,
      padding: spacing.md,
      paddingTop: spacing.md + 4,
      alignItems: 'center',
      minHeight: 130,
      boxShadow: 'inset 0 0 0 2px ' + c.brand,
    },
    personalityCheck: {
      position: 'absolute',
      top: 8,
      right: 0,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: c.brand,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 20,
    },
    personalityCheckText: {
      color: c.textInverse,
      fontSize: 10,
      fontWeight: '700',
    },
    personalityEmoji: { fontSize: 28, marginBottom: 4 },
    personalityTitle: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 2,
      textAlign: 'center',
    },
    personalityTitleSelected: { color: c.brand },
    personalityDesc: {
      fontSize: fontSize.xs,
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 14,
      paddingHorizontal: 2,
    },

    speakerBtn: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.cardAlt,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    speakerIcon: { fontSize: 16 },
    waveRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      height: 18,
      gap: 3,
    },
    waveBar: {
      width: 3,
      height: 16,
      backgroundColor: c.textInverse,
      borderRadius: 1.5,
    },

    // 语音设置
    voiceCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.lg,
      ...shadow.light,
    },
    voiceCardLeft: { marginRight: spacing.md },
    voiceEmoji: { fontSize: 36 },
    voiceCardRight: { flex: 1 },
    voiceCardTitle: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    voiceCardDesc: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      marginBottom: spacing.xs,
      lineHeight: 18,
    },
    voiceCardStatusRow: { flexDirection: 'row', alignItems: 'center' },
    voiceCardStatusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 6,
    },
    voiceCardStatusText: {
      fontSize: fontSize.xs,
      color: c.textSecondary,
      fontWeight: fontWeight.medium,
    },
    voiceCardChevron: {
      fontSize: 28,
      color: c.textTertiary,
      marginLeft: spacing.sm,
    },

    // 聊天记录入口
    chatCard: {
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.lg,
      ...shadow.light,
    },
    chatCardTopRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      marginBottom: spacing.md,
    },
    chatCountLabel: { fontSize: fontSize.sm, color: c.textSecondary },
    chatCountNumber: {
      fontSize: 32,
      fontWeight: fontWeight.bold,
      color: c.brand,
      marginHorizontal: 4,
    },
    chatEnterBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.brandTint,
      borderRadius: radius.pill,
      paddingVertical: spacing.sm,
    },
    chatEnterBtnText: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.brand,
    },

    // 全部设置
    settingsButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: radius.large,
      padding: spacing.lg,
      ...shadow.light,
    },
    settingsButtonIcon: { fontSize: 26, marginRight: spacing.md },
    settingsButtonText: {
      flex: 1,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
    },
    settingsButtonArrow: { fontSize: 28, color: c.textTertiary },

    versionText: {
      textAlign: 'center',
      fontSize: fontSize.xs,
      color: c.textTertiary,
      marginTop: spacing.lg,
      marginBottom: spacing.md,
    },

    divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.divider },
  });
}

export type ProfileStyles = ReturnType<typeof makeProfileStyles>;

/** 随主题切换的 profile 样式 */
export const useProfileStyles = createThemedStyles(makeProfileStyles);
