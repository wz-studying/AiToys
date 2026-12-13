import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { HabitOrbitMap } from '@/features/habit/components/habitOrbitMap';
import type { TodayTask } from '@/api/habitApi';
import { useHomeStyles } from '../styles';

interface Props {
  tasks: TodayTask[];
  completed: number;
  total: number;
  onPress: () => void;
}

export function OrbitSection({ tasks, completed, total, onPress }: Props) {
  const styles = useHomeStyles();
  if (tasks.length === 0) return null;

  return (
    <>
      <HabitOrbitMap tasks={tasks} completed={completed} total={total} onPress={onPress} />
      <View style={styles.orbitHintWrap}>
        <Text style={styles.orbitHintLine1}>✨ 点击星球标记完成或查看详情</Text>
        <Text style={styles.orbitHintLine2}>
          今日完成 <Text style={styles.orbitHintHighlight}>{completed}/{total}</Text> · 连续{' '}
          {completed} 天
        </Text>
      </View>
    </>
  );
}
