import React from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useHabitDetailStyles } from '../styles';
import { buildMonthGrid, WEEKDAY_LABELS, type CalendarCell } from '../model';
import type { HabitCalendarDay } from '@/api/habitApi';

interface Props {
  year: number;
  month: number;
  days: HabitCalendarDay[];
  onPrev: () => void;
  onNext: () => void;
}

export function HabitCalendarCard({ year, month, days, onPrev, onNext }: Props) {
  const styles = useHabitDetailStyles();
  const c = useSemanticColors();
  const cells = buildMonthGrid(year, month, days);

  const handlePress = (cell: CalendarCell) => {
    if (!cell.isCurrentMonth || cell.status === 'future') return;
    const text =
      cell.status === 'completed'
        ? '✅ 已完成打卡'
        : cell.status === 'partial'
          ? '🟡 部分完成'
          : '⚪ 未完成';
    Alert.alert(cell.key, text, [{ text: '好的' }]);
  };

  return (
    <View style={styles.calendarCard}>
      <View style={styles.calendarHeader}>
        <TouchableOpacity onPress={onPrev} hitSlop={10}>
          <Text style={styles.calendarNav}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.calendarTitle}>
          {year} 年 {month} 月
        </Text>
        <TouchableOpacity onPress={onNext} hitSlop={10}>
          <Text style={styles.calendarNav}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((w) => (
          <Text key={w} style={styles.weekdayCell}>
            {w}
          </Text>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {cells.map((cell, idx) => {
          let dotColor: string = c.textTertiary;
          if (cell.status === 'completed') dotColor = c.success;
          else if (cell.status === 'partial') dotColor = c.warning;
          else if (cell.status === 'missed') dotColor = c.danger;
          else if (cell.isToday) dotColor = c.info;

          const dim = !cell.isCurrentMonth;
          return (
            <TouchableOpacity
              key={`${cell.key}-${idx}`}
              style={styles.dayCell}
              activeOpacity={dim ? 1 : 0.7}
              onPress={() => handlePress(cell)}
              disabled={dim}
            >
              <Text style={[styles.dayNum, dim && styles.dayNumDim]}>{cell.day}</Text>
              <View style={[styles.dayDot, { backgroundColor: dotColor }]} />
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.legendRow}>
        <LegendItem color={c.success} label="已完成" />
        <LegendItem color={c.warning} label="部分" />
        <LegendItem color={c.danger} label="未完成" />
        <LegendItem color={c.info} label="今天" />
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  const styles = useHabitDetailStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}
