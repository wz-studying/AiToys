import React from 'react';
import { Text, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useHabitDetailStyles } from '../styles';
import type { MonthStats } from '../model';

export function HabitMonthStatsCard({ stats }: { stats: MonthStats }) {
  const styles = useHabitDetailStyles();
  const c = useSemanticColors();

  return (
    <View style={styles.statsCard}>
      <Text style={styles.statsTitle}>本月统计</Text>
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.completed}</Text>
          <Text style={styles.statLabel}>已完成 / {stats.total} 天</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: c.brand }]}>{stats.rate}%</Text>
          <Text style={styles.statLabel}>完成率</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.longest}</Text>
          <Text style={styles.statLabel}>最长连续</Text>
        </View>
      </View>
      <View style={styles.progressBarOuter}>
        <View style={[styles.progressBarInner, { width: `${stats.rate}%` }]} />
      </View>
    </View>
  );
}
