/**
 * @ts-nocheck
 * 打卡日历组件
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { CalendarDayItem, CheckInStatus } from '@/types';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
// 扩展 CheckInStatus 以包含 skipped
type ExtendedCheckInStatus = CheckInStatus | 'skipped' | undefined;

interface CheckInCalendarProps {
  year: number;
  month: number;
  days: CalendarDayItem[];
  onDayPress?: (day: CalendarDayItem) => void;
  style?: ViewStyle;
}

export const CheckInCalendar: React.FC<CheckInCalendarProps> = ({
  year,
  month,
  days,
  onDayPress,
  style,
}) => {
  const styles = useStyles();
  const c = useSemanticColors();

  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  const getStatusStyle = (status?: ExtendedCheckInStatus) => {
    switch (status) {
      case 'completed':
        return { bgColor: c.success, textColor: c.textInverse, icon: '✓' };
      case 'missed':
        return { bgColor: c.dangerTint, textColor: c.textTertiary, icon: '✗' };
      case 'skipped':
        return { bgColor: c.warningTint, textColor: c.warning, icon: '-' };
      default:
        return { bgColor: 'transparent', textColor: c.textPrimary, icon: '' };
    }
  };

  return (
    <View style={[styles.container, style]}>
      {/* 标题 */}
      <Text style={styles.title}>{year}年{month}月</Text>
      
      {/* 星期头 */}
      <View style={styles.weekdayRow}>
        {weekdays.map((day, index) => (
          <Text key={index} style={styles.weekdayText}>
            {day}
          </Text>
        ))}
      </View>
      
      {/* 日期网格 */}
      <View style={styles.daysGrid}>
        {days.map((day, index) => {
          const statusStyle = getStatusStyle((day as any).checkInStatus ?? (day as any).status);
          const isClickable = day.isCurrentMonth && onDayPress;
          
          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCell,
                day.isToday && styles.todayCell,
              ]}
              onPress={() => isClickable && onDayPress?.(day)}
              disabled={!isClickable}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.dayContent,
                  statusStyle.bgColor !== 'transparent' && { backgroundColor: statusStyle.bgColor },
                  day.isToday && styles.todayContent,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    { color: day.isToday ? c.textInverse : statusStyle.textColor },
                    !day.isCurrentMonth && styles.otherMonthText,
                  ]}
                >
                  {day.day}
                </Text>
                {statusStyle.icon && (
                  <Text style={[styles.statusIcon, { color: day.isToday ? c.textInverse : statusStyle.textColor }]}>
                    {statusStyle.icon}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      
      {/* 图例 */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: c.success }]} />
          <Text style={styles.legendText}>已完成</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: c.dangerTint }]} />
          <Text style={styles.legendText}>未完成</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: c.warningTint }]} />
          <Text style={styles.legendText}>已跳过</Text>
        </View>
      </View>
    </View>
  );
};

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    color: c.textTertiary,
    fontWeight: '500',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 2,
  },
  dayContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  todayCell: {},
  todayContent: {
    backgroundColor: c.brand,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '500',
  },
  statusIcon: {
    fontSize: 10,
    marginTop: 1,
  },
  otherMonthText: {
    color: c.textTertiary,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 4,
  },
  legendText: {
    fontSize: 12,
    color: c.textSecondary,
  },
});

const useStyles = createThemedStyles(makeStyles);
