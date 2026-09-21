/**
 * @ts-nocheck
 * 打卡日历组件
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { CalendarDayItem, CheckInStatus } from '@/types';
import { getWeekdayName } from '@/utils';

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
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  const getStatusStyle = (status?: ExtendedCheckInStatus) => {
    switch (status) {
      case 'completed':
        return { bgColor: '#4CAF50', textColor: '#fff', icon: '✓' };
      case 'missed':
        return { bgColor: '#FFEBEE', textColor: '#999', icon: '✗' };
      case 'skipped':
        return { bgColor: '#FFF3E0', textColor: '#FF9800', icon: '-' };
      default:
        return { bgColor: 'transparent', textColor: '#333', icon: '' };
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
                    { color: day.isToday ? '#fff' : statusStyle.textColor },
                    !day.isCurrentMonth && styles.otherMonthText,
                  ]}
                >
                  {day.day}
                </Text>
                {statusStyle.icon && (
                  <Text style={[styles.statusIcon, { color: day.isToday ? '#fff' : statusStyle.textColor }]}>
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
          <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
          <Text style={styles.legendText}>已完成</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#FFEBEE' }]} />
          <Text style={styles.legendText}>未完成</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#FFF3E0' }]} />
          <Text style={styles.legendText}>已跳过</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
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
    color: '#999',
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
    backgroundColor: '#007AFF',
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
    color: '#ccc',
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
    color: '#666',
  },
});
