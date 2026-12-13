import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { StatusBadge } from '@/components/common/statusBadge';
import { useHabitDetailStyles } from '../styles';
import { STATUS_LABEL, type TaskState } from '../model';

interface Props {
  taskName: string;
  emoji: string;
  frequencyText: string;
  remindText: string;
  status: TaskState;
  streak: number;
}

export function HabitOverviewCard({
  taskName,
  emoji,
  frequencyText,
  remindText,
  status,
  streak,
}: Props) {
  const styles = useHabitDetailStyles();
  const meta = STATUS_LABEL[status];

  return (
    <View style={styles.overviewCard}>
      <Text style={styles.overviewIcon}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.overviewName}>{taskName}</Text>
        <Text style={styles.overviewSub}>
          {frequencyText}
          {remindText ? ` ${remindText}` : ''}
        </Text>
        <View style={styles.overviewBadgeRow}>
          <StatusBadge type={meta.type} text={meta.text} />
          {streak > 0 && (
            <View style={styles.streakBadge}>
              <Text style={styles.streakText}>🔥 连续 {streak} 天</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
