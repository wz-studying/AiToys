import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useHabitDetailStyles } from '../styles';

interface Props {
  onBack: () => void;
  onCreate: () => void;
}

export function HabitDetailEmpty({ onBack, onCreate }: Props) {
  const styles = useHabitDetailStyles();

  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIconCircle}>
        <Text style={styles.emptyEmoji}>🌱</Text>
      </View>
      <Text style={styles.emptyTitle}>小智还在等小明的好习惯</Text>
      <Text style={styles.emptyText}>帮孩子设定一个小目标，一起见证成长的力量吧！</Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onCreate} activeOpacity={0.8}>
        <Text style={styles.emptyBtnText}>✨ 创建第一个习惯</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.emptyBtnSecondary} onPress={onBack} activeOpacity={0.8}>
        <Text style={styles.emptyBtnSecondaryText}>返回</Text>
      </TouchableOpacity>
    </View>
  );
}
