import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  EMOTION_KEY_MAP,
  formatYMD,
  type DayStats,
} from '@/api/weeklyStatsApi';
import { useWeeklyReportStyles } from '../styles';

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

interface HabitDayGridProps {
  days: DayStats[];
  onPickDay: (date: string) => void;
}

export function HabitDayGrid({ days, onPickDay }: HabitDayGridProps) {
  const styles = useWeeklyReportStyles();
  const todayKey = formatYMD(new Date());

  return (
    <View style={styles.dayGrid}>
      {days.map((d, i) => {
        const day = new Date(d.date);
        const isToday = formatYMD(day) === todayKey;
        const hasTask = d.habitTotal > 0;
        const isFull = hasTask && d.habitDone >= d.habitTotal;
        const partial = hasTask && d.habitDone > 0 && d.habitDone < d.habitTotal;

        return (
          <TouchableOpacity
            key={d.date}
            style={[styles.dayCell, isToday && styles.dayCellToday]}
            activeOpacity={0.7}
            onPress={() => onPickDay(d.date)}
          >
            <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
              周{WEEK_LABELS[i]}
            </Text>
            <Text style={[styles.dayNum, isToday && styles.dayNumToday]}>{day.getDate()}</Text>
            <View style={styles.dayStatusWrap}>
              {!hasTask ? (
                <Text style={styles.dayDash}>—</Text>
              ) : isFull ? (
                <Text style={styles.dayOk}>✅</Text>
              ) : partial ? (
                <Text style={styles.dayPartial}>
                  {d.habitDone}/{d.habitTotal}
                </Text>
              ) : (
                <Text style={styles.dayFail}>❌</Text>
              )}
            </View>
            {d.emotionType ? (
              <Text style={styles.dayEmotion}>{EMOTION_KEY_MAP[d.emotionType].emoji}</Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
