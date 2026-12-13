import { StyleSheet } from 'react-native';
import { spacing, radius, fontSize, fontWeight } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  sub: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.card,
    backgroundColor: c.cardAlt,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: c.border,
  },
  itemDanger: {
    backgroundColor: c.dangerTint,
    borderColor: c.danger,
  },
  itemMuted: {
    backgroundColor: c.cardAlt,
    borderColor: c.border,
  },
  itemEmoji: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  itemTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
  },
  itemDesc: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    marginTop: 2,
  },
  cancel: {
    marginTop: spacing.sm,
    paddingVertical: 12,
    borderRadius: radius.card,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: fontSize.md,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
});

export const useDevSheetStyles = createThemedStyles(makeStyles);
