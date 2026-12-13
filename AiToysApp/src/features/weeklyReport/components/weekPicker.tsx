import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { formatYMD, getWeekStart } from '@/api/weeklyStatsApi';
import { useWeeklyReportStyles } from '../styles';

interface WeekPickerProps {
  visible: boolean;
  current: Date;
  onClose: () => void;
  onPick: (d: Date) => void;
}

/** 前后各 4 周的周选择弹层 */
export function WeekPicker({ visible, current, onClose, onPick }: WeekPickerProps) {
  const styles = useWeeklyReportStyles();

  const weeks = useMemo(() => {
    const arr: Date[] = [];
    const base = getWeekStart();
    for (let i = -4; i <= 4; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i * 7);
      arr.push(d);
    }
    return arr;
  }, []);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalMask} onPress={onClose}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>选择周</Text>
          <ScrollView style={{ maxHeight: 320 }}>
            {weeks.map((w) => {
              const end = new Date(w);
              end.setDate(end.getDate() + 6);
              const active = formatYMD(w) === formatYMD(current);
              return (
                <TouchableOpacity
                  key={formatYMD(w)}
                  style={[styles.weekRow, active && styles.weekRowActive]}
                  onPress={() => onPick(w)}
                >
                  <Text style={[styles.weekText, active && styles.weekTextActive]}>
                    {w.getMonth() + 1}月{w.getDate()}日 - {end.getMonth() + 1}月{end.getDate()}日
                  </Text>
                  {active ? <Text style={styles.weekCheck}>✓</Text> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}
