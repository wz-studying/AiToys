/** 情绪趋势折线配色，情绪分值序列见 decorTokens.mood */
import { emotionTrend as trend, mood } from '@/styles/decorTokens';

export const emotionTrend = {
  score: {
    happy: mood.happy,
    scared: mood.scared,
    calm: mood.calm,
    sad: mood.sad,
    angry: mood.angry,
  },
  emptyPoint: trend.emptyPoint,
  line: trend.line,
  canvas: trend.canvas,
  alertBg: trend.alertBg,
  alertText: trend.alertText,
} as const;
