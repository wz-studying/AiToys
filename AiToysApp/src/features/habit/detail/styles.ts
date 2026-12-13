import { StyleSheet } from 'react-native';
import { fontSize, fontWeight, radius, spacing } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const makeHabitDetailStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.page },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: c.card,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    headerIcon: { width: 32, alignItems: 'center' },
    headerBack: { fontSize: 24, color: c.textPrimary },
    headerEdit: { fontSize: 18 },
    headerTitle: {
      flex: 1,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      textAlign: 'center',
      marginHorizontal: spacing.sm,
    },

    body: { padding: spacing.md, paddingBottom: spacing.lg },

    overviewCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    overviewIcon: { fontSize: 64, marginRight: spacing.md },
    overviewName: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 4,
    },
    overviewSub: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      marginBottom: spacing.sm,
    },
    overviewBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    streakBadge: {
      backgroundColor: c.warningTint,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
    },
    streakText: { fontSize: 12, fontWeight: '500', color: c.warningText },

    calendarCard: {
      backgroundColor: c.card,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    calendarHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.sm,
    },
    calendarNav: {
      fontSize: 24,
      color: c.brand,
      fontWeight: '600',
      paddingHorizontal: 12,
    },
    calendarTitle: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
    },
    weekdayRow: { flexDirection: 'row', marginBottom: spacing.xs },
    weekdayCell: {
      flex: 1,
      textAlign: 'center',
      fontSize: fontSize.xs,
      color: c.textSecondary,
      fontWeight: fontWeight.medium,
      paddingVertical: 4,
    },
    calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6 },
    dayNum: {
      fontSize: fontSize.sm,
      color: c.textPrimary,
      fontWeight: fontWeight.medium,
      marginBottom: 4,
    },
    dayNumDim: { color: c.textTertiary },
    dayDot: { width: 8, height: 8, borderRadius: 4 },
    legendRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: spacing.md,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.divider,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center' },
    legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
    legendText: { fontSize: 11, color: c.textSecondary },

    statsCard: {
      backgroundColor: c.card,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    statsTitle: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: spacing.sm,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    statItem: { alignItems: 'center', flex: 1 },
    statNumber: {
      fontSize: 22,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    statLabel: { fontSize: 11, color: c.textSecondary },
    progressBarOuter: {
      height: 8,
      backgroundColor: c.divider,
      borderRadius: 4,
      overflow: 'hidden',
    },
    progressBarInner: { height: 8, backgroundColor: c.brand, borderRadius: 4 },

    recordDate: {
      fontSize: fontSize.sm,
      color: c.textPrimary,
      fontWeight: fontWeight.medium,
      marginRight: spacing.md,
      minWidth: 90,
    },

    bottomActions: {
      padding: spacing.md,
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderTopColor: c.divider,
    },
    deleteBtn: {
      height: 44,
      borderRadius: radius.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteBtnText: {
      color: c.danger,
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
    },

    emptyWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyIconCircle: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: c.brandTint,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.lg,
    },
    emptyEmoji: { fontSize: 56 },
    emptyTitle: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: spacing.xs,
      textAlign: 'center',
    },
    emptyText: {
      fontSize: fontSize.md,
      color: c.textSecondary,
      marginBottom: spacing.lg,
      textAlign: 'center',
      lineHeight: 24,
    },
    emptyBtn: {
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      backgroundColor: c.brand,
      borderRadius: radius.pill,
      marginBottom: spacing.sm,
    },
    emptyBtnText: {
      color: c.textInverse,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    emptyBtnSecondary: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
    emptyBtnSecondaryText: { color: c.textSecondary, fontSize: fontSize.md },
  });

export const useHabitDetailStyles = createThemedStyles(makeHabitDetailStyles);
