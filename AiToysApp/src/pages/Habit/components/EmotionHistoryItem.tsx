/**
 * EmotionHistoryItem
 *
 * 单条情绪历史记录
 * - 大号 Emoji + 情绪名称 + 日期
 * - 事件描述（可选）
 */

import React from 'react';
import { View, Text } from 'react-native';
import { habitStyles } from '../styles';
import type { EmotionRecord, EmotionType } from '@/api/habitApi';
import { EMOTION_META } from './emotionMeta';

interface Props {
  item: EmotionRecord;
  /** 是否是首条（顶圆角） */
  isFirst?: boolean;
  /** 是否是末条（底圆角） */
  isLast?: boolean;
}

function formatRecordDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => `${n}`.padStart(2, '0');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yest = new Date(today);
    yest.setDate(yest.getDate() - 1);
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    if (target.getTime() === today.getTime()) return `今天 ${hh}:${mm}`;
    if (target.getTime() === yest.getTime()) return `昨天 ${hh}:${mm}`;
    return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
  } catch {
    return '';
  }
}

export const EmotionHistoryItem = React.memo(function EmotionHistoryItem({
  item,
  isFirst,
  isLast,
}: Props) {
  const meta = EMOTION_META[item.emotionType as EmotionType];
  return (
    <View
      style={[
        habitStyles.historyItem,
        isFirst && habitStyles.historyItemFirst,
        isLast && habitStyles.historyItemLast,
      ]}
    >
      <Text style={habitStyles.historyEmoji}>{meta?.emoji ?? '😐'}</Text>
      <View style={habitStyles.historyInfo}>
        <View style={habitStyles.historyTopRow}>
          <Text style={habitStyles.historyLabel}>{meta?.label ?? '未知'}</Text>
          <Text style={habitStyles.historyDate}>{formatRecordDate(item.recordedAt)}</Text>
        </View>
        {!!item.eventText && (
          <Text style={habitStyles.historyNote} numberOfLines={2}>
            {item.eventText}
          </Text>
        )}
      </View>
    </View>
  );
});
