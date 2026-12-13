import { Platform, StyleSheet } from 'react-native';
import { boxShadowOf } from '@/styles/shadow';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const makeChildProfileStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.cardAlt },
    fullCenter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: c.cardAlt,
    },
    loadingText: { marginTop: 12, color: c.textSecondary, fontSize: 14 },
    emptyEmoji: { fontSize: 56, marginBottom: 12 },
    emptyText: { fontSize: 16, color: c.textPrimary, marginBottom: 16, fontWeight: '600' },
    primaryBtn: {
      backgroundColor: c.info,
      paddingHorizontal: 24,
      paddingVertical: 10,
      borderRadius: 8,
    },
    primaryBtnText: { color: c.textInverse, fontSize: 14, fontWeight: '600' },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: c.cardAlt,
    },
    backArrow: { fontSize: 28, color: c.textPrimary, lineHeight: 28 },
    headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },
    editIconBtn: { width: 32, alignItems: 'flex-end' },
    editIcon: { fontSize: 18 },

    scrollContent: { paddingHorizontal: 16, paddingBottom: 24 },

    heroCard: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 20,
      alignItems: 'center',
      marginBottom: 16,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }) },
        default: {
          boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }),
          elevation: 2,
        },
      }),
    },
    bigAvatar: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: c.tints.peach,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      position: 'relative',
    },
    avatarImage: { width: 88, height: 88 },
    bigAvatarEmoji: { fontSize: 44 },
    avatarOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: c.overlay,
      paddingVertical: 4,
    },
    avatarOverlayText: {
      color: c.textInverse,
      fontSize: 11,
      textAlign: 'center',
      fontWeight: '600',
    },

    heroName: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      marginTop: 12,
    },
    heroNameInput: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      marginTop: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.info,
      paddingVertical: 4,
      minWidth: 120,
      textAlign: 'center',
    },

    heroMetaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      marginTop: 8,
    },
    metaPill: {
      backgroundColor: c.divider,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
      marginHorizontal: 3,
      marginVertical: 3,
    },
    metaPillText: { fontSize: 12, color: c.textSecondary },
    metaPillAccent: { backgroundColor: c.tints.peach },
    metaPillAccentText: { color: c.warning },

    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
      marginTop: 8,
    },
    statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
    statusText: { fontSize: 12, fontWeight: '600' },

    formCard: {
      backgroundColor: c.card,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 4,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }) },
        default: {
          boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }),
          elevation: 2,
        },
      }),
    },
    fieldRow: {
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    fieldLabel: {
      fontSize: 13,
      color: c.textTertiary,
      marginBottom: 6,
    },
    required: { color: c.danger, marginLeft: 2 },
    fieldValue: {
      fontSize: 15,
      color: c.textPrimary,
    },
    input: {
      backgroundColor: c.cardAlt,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 15,
      color: c.textPrimary,
      borderWidth: 1,
      borderColor: c.border,
      textAlignVertical: 'top',
    },

    optionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    optionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.cardAlt,
      marginRight: 8,
      marginVertical: 4,
    },
    optionChipActive: {
      backgroundColor: c.tints.blue,
      borderColor: c.info,
    },
    optionEmoji: { fontSize: 16, marginRight: 4 },
    optionText: { fontSize: 13, color: c.textSecondary },
    optionTextActive: { color: c.info, fontWeight: '600' },

    voiceGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    voiceChip: {
      alignItems: 'center',
      width: '23%',
      paddingVertical: 8,
      marginRight: '2%',
      marginVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.cardAlt,
    },
    voiceChipActive: {
      borderColor: c.info,
      backgroundColor: c.tints.blue,
    },
    voiceEmoji: { fontSize: 22, marginBottom: 2 },
    voiceLabel: { fontSize: 11, color: c.textSecondary },
    voiceLabelActive: { color: c.info, fontWeight: '600' },

    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    switchLabel: {
      fontSize: 13,
      color: c.textSecondary,
      flex: 1,
      marginRight: 12,
    },
    switch: {
      width: 44,
      height: 26,
      borderRadius: 13,
      backgroundColor: c.segmentBg,
      padding: 2,
      justifyContent: 'center',
    },
    switchOn: { backgroundColor: c.success },
    switchThumb: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.card,
    },
    switchThumbOn: { transform: [{ translateX: 18 }] },

    formError: {
      color: c.danger,
      fontSize: 13,
      marginTop: 12,
      marginBottom: 8,
      textAlign: 'center',
    },
    tipText: {
      marginTop: 16,
      color: c.textTertiary,
      fontSize: 12,
      textAlign: 'center',
    },

    footer: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      backgroundColor: c.card,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    },
    footerBtn: {
      flex: 1,
      height: 48,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: 4,
    },
    footerCancel: {
      backgroundColor: c.divider,
    },
    footerCancelText: { color: c.textPrimary, fontSize: 16, fontWeight: '600' },
    footerSave: {
      backgroundColor: c.info,
    },
    footerSaveDisabled: { backgroundColor: c.infoTint },
    footerSaveText: { color: c.textInverse, fontSize: 16, fontWeight: '600' },
  });

export const useChildProfileStyles = createThemedStyles(makeChildProfileStyles);
