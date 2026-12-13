import { type SemanticColors } from '@/styles/semanticTokens';
import { emotionTrend } from './emotionTrendColors';

const EMOTION_SCORE: Record<string, number> = {
  happy: 5,
  scared: 4,
  calm: 3,
  sad: 2,
  angry: 1,
};

export const CHART_WIDTH = 320;
export const CHART_HEIGHT = 160;
export const PAD_LEFT = 28;
export const PAD_RIGHT = 16;
export const PAD_TOP = 16;
export const PAD_BOTTOM = 36;
export const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
export const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

export const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export const emotionScore = (emotion: string) => EMOTION_SCORE[emotion] ?? 3;

/** 折线与网格的取色，只有网格底色跟主题 */
export function emotionChartColors(c: SemanticColors) {
  return {
    series: emotionTrend.score,
    empty: emotionTrend.emptyPoint,
    line: emotionTrend.line,
    canvas: emotionTrend.canvas,
    grid: c.border,
    gridMajor: c.borderStrong,
    pointBorder: c.card,
  };
}
