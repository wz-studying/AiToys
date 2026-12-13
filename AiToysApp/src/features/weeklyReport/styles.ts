import { StyleSheet, Platform } from 'react-native';
import { boxShadowOf } from '@/styles/shadow';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const makeWeeklyReportStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.cardAlt },
    fullCenter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.cardAlt,
    },
    loadingText: { marginTop: 12, color: c.textSecondary, fontSize: 14 },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    backArrow: { fontSize: 28, color: c.textPrimary, lineHeight: 28 },
    headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },
    headerIcon: { fontSize: 22 },

    scroll: { paddingBottom: 24 },

    heroCard: {
      backgroundColor: c.card,
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: 16,
      padding: 16,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }) },
        default: {
          boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.textPrimary, opacity: 0.05 }),
          elevation: 2,
        },
      }),
    },
    heroTop: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    childAvatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.brandTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    childAvatarText: { fontSize: 20, fontWeight: '700', color: c.warning },
    childName: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
    childMeta: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    todayBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: c.tints.blue,
    },
    todayBtnText: { color: c.info, fontWeight: '600', fontSize: 12 },
    summary: {
      fontSize: 14,
      color: c.textPrimary,
      lineHeight: 22,
      backgroundColor: c.cardAlt,
      padding: 12,
      borderRadius: 10,
    },

    metricsRow: {
      flexDirection: 'row',
      paddingHorizontal: 12,
      marginBottom: 8,
    },
    metricCard: {
      flex: 1,
      alignItems: 'center',
      backgroundColor: c.card,
      marginHorizontal: 4,
      paddingVertical: 12,
      borderRadius: 12,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }) },
        default: {
          boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.04 }),
          elevation: 1,
        },
      }),
    },
    metricIconWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    metricIcon: { fontSize: 16 },
    metricLabel: { fontSize: 11, color: c.textTertiary, marginBottom: 4 },
    metricValue: { fontSize: 16, fontWeight: '700' },
    metricEmoji: { fontSize: 24 },
    metricPoints: { fontSize: 12, color: c.textSecondary },

    ringCenter: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    ringText: { fontSize: 12, fontWeight: '700' },

    section: {
      backgroundColor: c.card,
      marginHorizontal: 16,
      marginBottom: 12,
      borderRadius: 16,
      padding: 16,
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }) },
        default: {
          boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.04 }),
          elevation: 1,
        },
      }),
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: c.textPrimary,
      marginBottom: 12,
    },

    dayGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    dayCell: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      marginHorizontal: 2,
      borderRadius: 8,
      backgroundColor: c.cardAlt,
    },
    dayCellToday: { backgroundColor: c.tints.blue },
    dayLabel: { fontSize: 10, color: c.textTertiary, marginBottom: 2 },
    dayLabelToday: { color: c.info, fontWeight: '600' },
    dayNum: { fontSize: 16, fontWeight: '700', color: c.textPrimary, marginBottom: 4 },
    dayNumToday: { color: c.info },
    dayStatusWrap: { minHeight: 18 },
    dayDash: { fontSize: 12, color: c.textTertiary },
    dayOk: { fontSize: 14 },
    dayPartial: { fontSize: 10, color: c.warning, fontWeight: '700' },
    dayFail: { fontSize: 14 },
    dayEmotion: { fontSize: 14, marginTop: 2 },

    chartWrap: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      height: 130,
      paddingVertical: 8,
    },
    barCol: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    barValue: {
      fontSize: 11,
      color: c.textPrimary,
      fontWeight: '700',
      marginBottom: 4,
    },
    bar: {
      width: '60%',
      borderRadius: 4,
    },
    barEmoji: { fontSize: 18, marginTop: 4 },
    barLabel: { fontSize: 10, color: c.textTertiary, marginTop: 2 },
    chartEmpty: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chartEmptyText: { color: c.textTertiary, fontSize: 12 },

    dominantText: {
      textAlign: 'center',
      fontSize: 13,
      color: c.textPrimary,
      marginTop: 8,
      fontWeight: '600',
    },

    suggestionRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginVertical: 4,
    },
    suggestionBullet: { fontSize: 14, marginRight: 8, marginTop: 1 },
    suggestionText: {
      flex: 1,
      fontSize: 13,
      color: c.textPrimary,
      lineHeight: 22,
    },
    encourageBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.warmSoft,
      padding: 12,
      borderRadius: 10,
      marginTop: 12,
    },
    encourageEmoji: { fontSize: 22, marginRight: 8 },
    encourageText: {
      flex: 1,
      fontSize: 13,
      color: c.warningText,
      fontWeight: '500',
    },

    bottomActions: {
      paddingHorizontal: 16,
      marginTop: 4,
    },
    shareBtn: {
      height: 48,
      borderRadius: 12,
      backgroundColor: c.info,
      alignItems: 'center',
      justifyContent: 'center',
      ...Platform.select({
        web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.info, opacity: 0.3 }) },
        default: {
          boxShadow: boxShadowOf({ y: 4, blur: 8, color: c.info, opacity: 0.3 }),
          elevation: 3,
        },
      }),
    },
    shareBtnText: { color: c.textInverse, fontSize: 16, fontWeight: '600' },
    monthLink: {
      alignItems: 'center',
      paddingVertical: 16,
    },
    monthLinkText: { color: c.info, fontSize: 14, fontWeight: '500' },

    empty: { alignItems: 'center', paddingVertical: 100, paddingHorizontal: 24 },

    modalMask: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'flex-end',
    },
    modalSheet: {
      backgroundColor: c.card,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 24,
    },
    modalHandle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.segmentBg,
      marginVertical: 8,
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.textPrimary,
      paddingVertical: 8,
    },
    weekRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    weekRowActive: { backgroundColor: c.tints.blue },
    weekText: { flex: 1, fontSize: 14, color: c.textPrimary },
    weekTextActive: { color: c.info, fontWeight: '600' },
    weekCheck: { color: c.info, fontWeight: '700', fontSize: 16 },
  });

export const useWeeklyReportStyles = createThemedStyles(makeWeeklyReportStyles);
