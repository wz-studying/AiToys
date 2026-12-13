import {
  View, Text, StyleSheet,
  Platform,
} from 'react-native';
import { spacing, radius } from '@/styles/designTokens';
import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
import { emotionTrend } from './emotionTrendColors';

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.06 }) },
      default: {
        boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.textPrimary, opacity: 0.06 }),
        elevation: 2,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: c.textPrimary,
  },
  headerHint: {
    fontSize: 11,
    color: c.textTertiary,
  },
  chartWrap: {
    alignItems: 'center',
    marginVertical: 4,
  },
  svg: {
    position: 'relative',
    backgroundColor: emotionTrend.canvas,
    borderRadius: 8,
  },
  gridLine: {
    position: 'absolute',
    height: 1,
  },
  yLabel: {
    position: 'absolute',
    fontSize: 10,
    color: c.textSecondary,
    width: 16,
    textAlign: 'center',
  },
  pointHost: {
    position: 'absolute',
  },
  point: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  pointEmoji: {
    position: 'absolute',
    fontSize: 16,
    width: 16,
    textAlign: 'center',
  },
  xAxis: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xLabel: {
    fontSize: 10,
    color: c.textSecondary,
    width: 28,
    textAlign: 'center',
  },
  alertBox: {
    backgroundColor: emotionTrend.alertBg,
    borderRadius: 8,
    padding: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  alertText: {
    fontSize: 13,
    color: emotionTrend.alertText,
    fontWeight: '500',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  dayCell: {
    alignItems: 'center',
    minWidth: 32,
  },
  dayLabel: {
    fontSize: 11,
    color: c.textSecondary,
    marginBottom: 4,
  },
  dayEmoji: {
    fontSize: 18,
  },
});

export const useEmotionTrendStyles = createThemedStyles(makeStyles);
