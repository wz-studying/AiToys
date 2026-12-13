import React from 'react';
import { Text, View } from 'react-native';

import { EMOTION_KEY_MAP, type EmotionKey } from '@/api/weeklyStatsApi';
import { useWeeklyReportStyles } from '../styles';

interface EmotionBarChartProps {
  distribution: Record<EmotionKey, number>;
}

export function EmotionBarChart({ distribution }: EmotionBarChartProps) {
  const styles = useWeeklyReportStyles();

  const data = (Object.keys(EMOTION_KEY_MAP) as unknown as EmotionKey[]).map((k) => ({
    key: k,
    label: EMOTION_KEY_MAP[k].label,
    emoji: EMOTION_KEY_MAP[k].emoji,
    color: EMOTION_KEY_MAP[k].color,
    value: distribution[k] || 0,
  }));
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View style={styles.chartWrap}>
      {data.map((d) => (
        <View key={d.key} style={styles.barCol}>
          <Text style={styles.barValue}>{d.value}</Text>
          <View
            style={[styles.bar, { height: (d.value / max) * 80 + 4, backgroundColor: d.color }]}
          />
          <Text style={styles.barEmoji}>{d.emoji}</Text>
          <Text style={styles.barLabel}>{d.label}</Text>
        </View>
      ))}
      {total === 0 ? (
        <View style={styles.chartEmpty}>
          <Text style={styles.chartEmptyText}>本周暂无情绪数据</Text>
        </View>
      ) : null}
    </View>
  );
}
