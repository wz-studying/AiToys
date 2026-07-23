/**
 * 情绪 Meta 数据（图标 + 名称 + 颜色）
 * 与 api/habitApi.ts 的 EmotionType 对齐
 */

import { palette } from '@/styles/designTokens';

export type EmotionType = 'happy' | 'calm' | 'sad' | 'angry' | 'scared';

export const EMOTION_META: Record<
  EmotionType,
  { label: string; emoji: string; color: string }
> = {
  happy: { label: '开心', emoji: '😊', color: palette.warning },
  calm: { label: '平静', emoji: '😐', color: palette.brand },
  sad: { label: '难过', emoji: '😢', color: palette.gray[500] },
  angry: { label: '生气', emoji: '😡', color: palette.danger },
  scared: { label: '害怕', emoji: '😨', color: palette.gray[400] },
};
