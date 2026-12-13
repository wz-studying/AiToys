import { Dimensions, Platform, StyleSheet } from 'react-native';
import { boxShadowOf } from '@/styles/shadow';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const CARD_GAP = 12;
export const CARDS_PER_ROW = 2;

const { width: SCREEN_W } = Dimensions.get('window');
export const CARD_WIDTH = (SCREEN_W - 32 - CARD_GAP * (CARDS_PER_ROW - 1)) / CARDS_PER_ROW;

export const makeMedalWallStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.cardAlt,
    },

    categoryScroll: {
      maxHeight: 50,
    },
    categoryContainer: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 8,
      flexDirection: 'row',
    },
    categoryChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: c.card,
      marginRight: 8,
    },
    categoryChipActive: {
      backgroundColor: c.info,
    },
    categoryEmoji: {
      fontSize: 14,
      marginRight: 4,
    },
    categoryLabel: {
      fontSize: 13,
      color: c.textSecondary,
    },
    categoryLabelActive: {
      color: c.textInverse,
      fontWeight: '600',
    },
    categoryCount: {
      marginLeft: 4,
      backgroundColor: c.divider,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 10,
    },
    categoryCountActive: {
      backgroundColor: c.brandGlassStrong,
    },
    categoryCountText: {
      fontSize: 11,
      color: c.textTertiary,
    },
    categoryCountTextActive: {
      color: c.textInverse,
    },

    statsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      marginHorizontal: 16,
      marginVertical: 12,
      padding: 16,
      borderRadius: 16,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.textPrimary, opacity: 0.05 }) },
        default: {
          boxShadow: boxShadowOf({ y: 2, blur: 8, color: c.textPrimary, opacity: 0.05 }),
          elevation: 2,
        },
      }),
    },
    statItem: {
      flex: 1,
      alignItems: 'center',
    },
    statValue: {
      fontSize: 24,
      fontWeight: '700',
      color: c.textPrimary,
    },
    statPercent: {
      color: c.info,
    },
    statLabel: {
      fontSize: 12,
      color: c.textTertiary,
      marginTop: 2,
    },
    statDivider: {
      width: 1,
      height: 30,
      backgroundColor: c.segmentBg,
    },
    progressBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 3,
      backgroundColor: c.divider,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: c.info,
    },

    list: {
      paddingHorizontal: 16,
      paddingBottom: 32,
    },
    row: {
      justifyContent: 'flex-start',
      gap: CARD_GAP,
      marginBottom: CARD_GAP,
    },
    cardWrap: {
      width: CARD_WIDTH,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 16,
      paddingVertical: 18,
      paddingHorizontal: 12,
      alignItems: 'center',
      position: 'relative',
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.06 }) },
        default: {
          boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.textPrimary, opacity: 0.06 }),
          elevation: 2,
        },
      }),
    },
    glowRing: {
      position: 'absolute',
      top: -4,
      left: -4,
      right: -4,
      bottom: -4,
      borderRadius: 20,
      opacity: 0.3,
    },
    medalCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    medalInner: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    medalIcon: {
      fontSize: 28,
    },
    medalName: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
      textAlign: 'center',
      marginBottom: 6,
    },
    medalNameLocked: {
      color: c.textTertiary,
    },
    unlockDate: {
      fontSize: 11,
      color: c.textTertiary,
      marginBottom: 6,
    },
    lockHint: {
      fontSize: 11,
      color: c.textSecondary,
      fontStyle: 'italic',
      marginBottom: 6,
    },
    categoryTag: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
    },
    categoryTagText: {
      fontSize: 9,
      fontWeight: '600',
    },
    newBadge: {
      position: 'absolute',
      top: 4,
      right: 4,
      backgroundColor: c.danger,
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 4,
    },
    newText: {
      color: c.textInverse,
      fontSize: 9,
      fontWeight: '700',
    },

    loadingGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 16,
      gap: CARD_GAP,
    },
    skeletonCard: {
      width: CARD_WIDTH,
      height: 160,
      borderRadius: 16,
      backgroundColor: c.segmentBg,
    },

    emptyWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 40,
    },
    emptyEmoji: {
      fontSize: 64,
      marginBottom: 16,
    },
    emptyText: {
      fontSize: 16,
      color: c.textSecondary,
      textAlign: 'center',
      marginBottom: 20,
    },
    emptyBtn: {
      backgroundColor: c.info,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 20,
    },
    emptyBtnText: {
      color: c.textInverse,
      fontSize: 14,
      fontWeight: '600',
    },

    modalMask: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: c.card,
      borderRadius: 24,
      padding: 24,
      width: '85%',
      maxWidth: 340,
      alignItems: 'center',
    },
    modalClose: {
      position: 'absolute',
      top: 12,
      right: 12,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: c.divider,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCloseText: {
      fontSize: 16,
      color: c.textSecondary,
    },
    detailMedalCircle: {
      width: 100,
      height: 100,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    detailMedalInner: {
      width: 76,
      height: 76,
      borderRadius: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailMedalIcon: {
      fontSize: 40,
    },
    detailName: {
      fontSize: 20,
      fontWeight: '700',
      color: c.textPrimary,
      textAlign: 'center',
      marginBottom: 8,
    },
    detailCategoryTag: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      marginBottom: 12,
    },
    detailCategoryText: {
      fontSize: 13,
      fontWeight: '600',
    },
    detailDesc: {
      fontSize: 14,
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: 16,
    },
    unlockedInfo: {
      backgroundColor: c.successTint,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
      width: '100%',
    },
    unlockedText: {
      fontSize: 13,
      color: c.successText,
      textAlign: 'center',
      fontWeight: '500',
    },
    lockedInfo: {
      backgroundColor: c.cardAlt,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
      width: '100%',
      alignItems: 'center',
    },
    lockedText: {
      fontSize: 13,
      color: c.textSecondary,
      textAlign: 'center',
    },
    progressHint: {
      fontSize: 12,
      color: c.textTertiary,
      marginTop: 4,
    },

    celebrationMask: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'center',
      alignItems: 'center',
    },
    celebrationContent: {
      backgroundColor: c.card,
      borderRadius: 28,
      padding: 32,
      width: '85%',
      maxWidth: 320,
      alignItems: 'center',
    },
    celebrationEmoji: {
      fontSize: 56,
      marginBottom: 8,
    },
    celebrationTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      marginBottom: 20,
    },
    celebrationMedal: {
      width: 100,
      height: 100,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    celebrationMedalInner: {
      width: 76,
      height: 76,
      borderRadius: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    celebrationMedalIcon: {
      fontSize: 40,
    },
    celebrationName: {
      fontSize: 18,
      fontWeight: '700',
      color: c.textPrimary,
      marginBottom: 8,
    },
    celebrationDesc: {
      fontSize: 14,
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: 24,
    },
    celebrationBtn: {
      backgroundColor: c.info,
      paddingHorizontal: 40,
      paddingVertical: 14,
      borderRadius: 24,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.info, opacity: 0.3 }) },
        default: {
          boxShadow: boxShadowOf({ y: 4, blur: 8, color: c.info, opacity: 0.3 }),
          elevation: 4,
        },
      }),
    },
    celebrationBtnText: {
      color: c.textInverse,
      fontSize: 16,
      fontWeight: '600',
    },
  });

export const useMedalWallStyles = createThemedStyles(makeMedalWallStyles);
