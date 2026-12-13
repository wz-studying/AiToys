import React from 'react';
import { Text, View } from 'react-native';

import { useMedalWallStyles } from '../styles';

interface MedalStatsCardProps {
  unlocked: number;
  total: number;
  percent: number;
}

export function MedalStatsCard({ unlocked, total, percent }: MedalStatsCardProps) {
  const styles = useMedalWallStyles();

  return (
    <View style={styles.statsCard}>
      <View style={styles.statItem}>
        <Text style={styles.statValue}>{unlocked}</Text>
        <Text style={styles.statLabel}>已解锁</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statItem}>
        <Text style={styles.statValue}>{total}</Text>
        <Text style={styles.statLabel}>总计</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statItem}>
        <Text style={[styles.statValue, styles.statPercent]}>{percent}%</Text>
        <Text style={styles.statLabel}>完成度</Text>
      </View>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}
