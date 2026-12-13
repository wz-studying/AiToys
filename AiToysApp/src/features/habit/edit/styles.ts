import { StyleSheet } from 'react-native';
import { fontSize, fontWeight, radius, spacing } from '@/styles/designTokens';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const makeHabitEditStyles = (c: SemanticColors) =>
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
    headerIcon: { width: 60, alignItems: 'flex-start' },
    headerBack: { fontSize: 24, color: c.textPrimary },
    headerSave: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.brand,
      paddingHorizontal: 4,
    },
    headerSaveDisabled: { color: c.textTertiary },
    headerTitle: {
      flex: 1,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      textAlign: 'center',
    },

    body: { padding: spacing.md, paddingBottom: spacing.lg },

    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: { color: c.textSecondary, fontSize: fontSize.sm },
    emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
    emptyText: { fontSize: fontSize.base, color: c.textSecondary },

    field: { marginBottom: spacing.lg },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      marginBottom: spacing.xs,
    },
    label: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
    },
    fieldSubLabel: {
      fontSize: 12,
      color: c.textSecondary,
      marginBottom: 4,
    },
    counter: {
      fontSize: fontSize.xs,
      color: c.textTertiary,
    },
    input: {
      height: 44,
      borderRadius: radius.card,
      backgroundColor: c.card,
      paddingHorizontal: spacing.md,
      fontSize: fontSize.base,
      color: c.textPrimary,
      borderWidth: 1,
      borderColor: c.divider,
    },
    inputError: { borderColor: c.danger },
    hint: {
      fontSize: fontSize.xs,
      color: c.textSecondary,
      marginTop: 4,
    },

    emojiRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginHorizontal: -2,
    },
    emojiCell: {
      width: 44,
      height: 44,
      borderRadius: radius.card,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
      margin: 2,
      borderWidth: 1.5,
      borderColor: c.divider,
    },
    emojiCellActive: { borderColor: c.brand, backgroundColor: c.page },
    emojiText: { fontSize: 22 },

    previewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: spacing.sm,
      padding: spacing.sm,
      backgroundColor: c.card,
      borderRadius: radius.card,
    },
    previewIcon: { fontSize: 32, marginRight: spacing.sm },
    previewName: {
      fontSize: fontSize.base,
      color: c.textPrimary,
      fontWeight: fontWeight.medium,
    },

    freqRow: {
      flexDirection: 'row',
      marginHorizontal: -spacing.xs,
    },
    freqCell: {
      flex: 1,
      marginHorizontal: spacing.xs,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.card,
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.divider,
      alignItems: 'center',
    },
    freqCellActive: { borderColor: c.brand, backgroundColor: c.brandTint },
    freqLabel: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    freqLabelActive: { color: c.brand },
    freqSub: {
      fontSize: 11,
      color: c.textSecondary,
      textAlign: 'center',
    },
    freqSubActive: { color: c.brand },

    weekRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    weekCell: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.divider,
      alignItems: 'center',
      justifyContent: 'center',
    },
    weekCellActive: { backgroundColor: c.brand, borderColor: c.brand },
    weekText: {
      fontSize: fontSize.sm,
      color: c.textPrimary,
      fontWeight: fontWeight.medium,
    },
    weekTextActive: { color: c.textInverse },

    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
    },
    channelRow: {
      marginTop: spacing.sm,
      backgroundColor: c.card,
      borderRadius: radius.card,
      paddingHorizontal: spacing.md,
    },
    channelLabel: {
      fontSize: fontSize.base,
      color: c.textPrimary,
      flex: 1,
    },

    tipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: c.tints.orange,
      borderRadius: radius.card,
      padding: spacing.sm,
      marginTop: spacing.md,
    },
    tipEmoji: { fontSize: 16, marginRight: 6 },
    tipText: {
      flex: 1,
      fontSize: 12,
      color: c.brandText,
      lineHeight: 18,
    },

    deleteBtn: {
      height: 48,
      borderRadius: radius.card,
      borderWidth: 1.5,
      borderColor: c.danger,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
    },
    deleteBtnText: {
      color: c.danger,
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
    },
    deleteHint: {
      fontSize: 11,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
  });

export const useHabitEditStyles = createThemedStyles(makeHabitEditStyles);
