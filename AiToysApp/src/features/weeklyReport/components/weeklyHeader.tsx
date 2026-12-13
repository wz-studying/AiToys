import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { PAGE_TITLE } from '@/constants/messages';
import { useWeeklyReportStyles } from '../styles';

interface WeeklyHeaderProps {
  onBack: () => void;
  onPick: () => void;
}

export function WeeklyHeader({ onBack, onPick }: WeeklyHeaderProps) {
  const styles = useWeeklyReportStyles();

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={10}>
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{PAGE_TITLE.WeeklyReport}</Text>
      <TouchableOpacity onPress={onPick} hitSlop={10}>
        <Text style={styles.headerIcon}>📅</Text>
      </TouchableOpacity>
    </View>
  );
}
