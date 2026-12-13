/**
 * 情绪 Meta 数据（图标 + 名称 + 颜色）
 * 与 api/habitApi 的 EmotionType 对齐
 */

import { mood } from '@/styles/decorTokens';

export type EmotionType = 'happy' | 'calm' | 'sad' | 'angry' | 'scared';

export const EMOTION_META: Record<
  EmotionType,
  { label: string; emoji: string; color: string }
> = {
  happy: { label: '开心', emoji: '😊', color: mood.happy },
  calm: { label: '平静', emoji: '😐', color: mood.calm },
  sad: { label: '难过', emoji: '😢', color: mood.sad },
  angry: { label: '生气', emoji: '😡', color: mood.angry },
  scared: { label: '害怕', emoji: '😨', color: mood.scared },
};
