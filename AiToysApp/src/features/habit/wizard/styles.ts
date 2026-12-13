import { StyleSheet } from 'react-native';
import { spacing, radius, fontSize, fontWeight } from '@/styles/designTokens';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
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
  closeBtn: { width: 32, alignItems: 'flex-start' },
  closeIcon: {
    fontSize: 20,
    color: c.textPrimary,
    paddingHorizontal: 4,
    fontWeight: '500',
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
  },

  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    backgroundColor: c.card,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: c.divider,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.card,
  },
  stepDotActive: { borderColor: c.brand, backgroundColor: c.brand },
  stepDotPassed: { borderColor: c.brand, backgroundColor: c.brand },
  stepDotText: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: c.textTertiary,
  },
  stepDotTextActive: { color: c.textInverse },
  stepLine: {
    width: 32,
    height: 2,
    backgroundColor: c.divider,
    marginHorizontal: 4,
  },
  stepLinePassed: { backgroundColor: c.brand },

  body: { padding: spacing.md, paddingBottom: spacing.xl },

  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginBottom: spacing.md,
  },

  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  templateCell: {
    width: '50%',
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
    alignItems: 'center',
  },
  templateCellActive: { opacity: 0.98 },
  templateIconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.largeCard,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 1.5,
    borderColor: c.divider,
  },
  templateIcon: { fontSize: 32 },
  templateTip: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  templateName: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  templateNameActive: { color: c.brand, fontWeight: fontWeight.semibold },

  filterScroll: { marginVertical: spacing.sm },
  filterRow: { flexDirection: 'row', paddingHorizontal: spacing.xs },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: c.card,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: c.divider,
  },
  filterChipActive: {
    backgroundColor: c.brandTint,
    borderColor: c.brand,
  },
  filterChipIcon: { fontSize: 16, marginRight: 4 },
  filterChipText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  filterChipTextActive: {
    color: c.brand,
    fontWeight: fontWeight.semibold,
  },
  ageChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: c.card,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: c.divider,
  },
  ageChipActive: {
    backgroundColor: c.accentTint,
    borderColor: c.accent,
  },
  ageChipText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },
  ageChipTextActive: {
    color: c.accent,
    fontWeight: fontWeight.semibold,
  },
  emptyFilter: {
    width: '100%',
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: fontSize.md,
    color: c.textSecondary,
    marginBottom: spacing.sm,
  },
  emptyFilterReset: {
    fontSize: fontSize.sm,
    color: c.brand,
    fontWeight: fontWeight.medium,
  },

  divider: {
    height: 1,
    backgroundColor: c.divider,
    marginVertical: spacing.md,
  },

  fieldBlock: { marginBottom: spacing.md },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.xs,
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
  hint: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    marginTop: 4,
  },

  customRow: { flexDirection: 'row', alignItems: 'center' },
  emojiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -2,
    marginTop: spacing.xs,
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

  freqRow: { flexDirection: 'row', marginHorizontal: -spacing.xs },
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
  freqCellActive: { borderColor: c.brand, backgroundColor: c.brand + '10' },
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

  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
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
  switchLabel: {
    fontSize: fontSize.base,
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },
  channelRow: {
    backgroundColor: c.card,
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
  },
  channelLabel: {
    fontSize: fontSize.base,
    color: c.textPrimary,
    flex: 1,
  },

  medalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.tints.orange,
    borderRadius: radius.card,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  medalEmoji: { fontSize: 48, marginRight: spacing.md },
  medalTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: c.warningText,
    marginBottom: 2,
  },
  medalSub: { fontSize: fontSize.xs, color: c.warningText },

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
    color: c.warningText,
    lineHeight: 18,
  },

  summaryBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.divider,
  },
  summaryText: {
    fontSize: fontSize.sm,
    color: c.textPrimary,
    textAlign: 'center',
  },

  footer: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: c.card,
    borderTopWidth: 1,
    borderTopColor: c.divider,
  },
  footerBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnPrimary: { backgroundColor: c.brand },
  footerBtnSecondary: {
    backgroundColor: c.page,
    borderWidth: 1.5,
    borderColor: c.brand,
  },
  footerBtnDisabled: { opacity: 0.5 },
  footerBtnPrimaryText: {
    color: c.textInverse,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  footerBtnSecondaryText: {
    color: c.brand,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
});

export const useWizardStyles = createThemedStyles(makeStyles);
