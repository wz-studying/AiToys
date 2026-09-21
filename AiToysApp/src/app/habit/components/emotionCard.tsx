/**
 * EmotionCard
 *
 * 今日情绪卡片（渐变背景）
 * - 顶部：今日情绪标签
 * - 中部：大号情绪 Emoji + 情绪名称
 * - 底部：事件描述（如有） + 记录时间
 *
 * 用法：
 *   <EmotionCard record={emotionRecord} />
 */

import React from 'react';
import { View, Text } from 'react-native';
import { habitStyles } from '../styles';
import { EMOTION_META, type EmotionType } from './emotionMeta';
import type { EmotionRecord } from '@/api/habitApi';

interface Props {
  record: EmotionRecord | null;
}

function formatRecordTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => `${n}`.padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

export const EmotionCard = React.memo(function EmotionCard({ record }: Props) {
  if (!record) return null;
  const meta = EMOTION_META[record.emotionType as EmotionType];
  if (!meta) return null;

  return (
    <View style={habitStyles.emotionTodayCard}>
      <View style={habitStyles.emotionCardRow}>
        <Text style={habitStyles.emotionCardEmoji}>{meta.emoji}</Text>
        <View style={habitStyles.emotionCardInfo}>
          <Text style={habitStyles.emotionCardLabel}>今天的心情：{meta.label}</Text>
          {!!record.eventText && (
            <Text style={habitStyles.emotionCardNote} numberOfLines={3}>
              {record.eventText}
            </Text>
          )}
          {!!record.aiResponseText && (
            <Text style={habitStyles.emotionCardNote} numberOfLines={2}>
              💬 {record.aiResponseText}
            </Text>
          )}
          <Text style={habitStyles.emotionCardTime}>
            记录于 {formatRecordTime(record.recordedAt)}
          </Text>
        </View>
      </View>
    </View>
  );
});

export const EmotionEmpty = React.memo(function EmotionEmpty() {
  return (
    <View style={habitStyles.emotionNoToday}>
      <Text style={habitStyles.emotionNoTodayEmoji}>💭</Text>
      <Text style={habitStyles.emotionNoTodayText}>今天还没有记录心情</Text>
    </View>
  );
});
