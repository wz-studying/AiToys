/**
 * EmotionHistoryItem
 *
 * 单条情绪历史记录
 * - 大号 Emoji + 情绪名称 + 日期
 * - 事件描述（可选）
 * - 点击→跳转该日详情页（未传 onPress 时默认跳 /habit/day/:date）
 */

import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { habitStyles } from '../styles';
import type { EmotionRecord, EmotionType } from '@/api/habitApi';
import { EMOTION_META } from './emotionMeta';

interface Props {
  item: EmotionRecord;
  /** 是否是首条（顶圆角） */
  isFirst?: boolean;
  /** 是否是末条（底圆角） */
  isLast?: boolean;
  /** 是否是今日记录（显示"今天"小标签） */
  isToday?: boolean;
  /** 自定义点击事件；不传时默认跳转 /habit/day/:date */
  onPress?: (item: EmotionRecord) => void;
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

/** 把 ISO 时间转成 YYYY-MM-DD 给详情页用 */
export function emotionDateKey(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    const pad = (n: number) => `${n}`.padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export const EmotionHistoryItem = React.memo(function EmotionHistoryItem({
  item,
  isFirst,
  isLast,
  isToday,
  onPress,
}: Props) {
  const router = useRouter();
  const meta = EMOTION_META[item.emotionType as EmotionType];

  const handlePress = useCallback(() => {
    if (onPress) {
      onPress(item);
      return;
    }
    // 默认行为：跳转到当天详情页（包含任务 + 情绪 + 文字记录）
    const date = emotionDateKey(item.recordedAt);
    router.push(`/habit/day/${date}` as any);
  }, [onPress, item, router]);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      style={[
        habitStyles.historyItem,
        isFirst && habitStyles.historyItemFirst,
        isLast && habitStyles.historyItemLast,
        isToday && habitStyles.historyItemToday,
      ]}
    >
      <Text style={habitStyles.historyEmoji}>{meta?.emoji ?? '😐'}</Text>
      <View style={habitStyles.historyInfo}>
        <View style={habitStyles.historyTopRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={habitStyles.historyLabel}>{meta?.label ?? '未知'}</Text>
            {isToday ? (
              <View style={habitStyles.historyTodayBadge}>
                <Text style={habitStyles.historyTodayBadgeText}>今天</Text>
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={habitStyles.historyDate}>{formatRecordDate(item.recordedAt)}</Text>
            <Text style={habitStyles.historyChevron}>›</Text>
          </View>
        </View>
        {!!item.eventText && (
          <Text style={habitStyles.historyNote} numberOfLines={2}>
            {item.eventText}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
});
