/**
 * 习惯日历页面
 * 以月视图展示所有习惯的完成情况
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card } from '../../components/common';
import { useHabitStore } from '../../store/useHabitStoreV2';

// 星期标题
const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

// 月份名称
const MONTH_NAMES = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'
];

// 模拟习惯打卡数据
const mockCheckIns: Record<string, string[]> = {
  '2026-07-01': ['habit-1', 'habit-2'],
  '2026-07-02': ['habit-1'],
  '2026-07-03': ['habit-1', 'habit-2'],
  '2026-07-04': ['habit-1', 'habit-2'],
  '2026-07-05': [],
  '2026-07-06': ['habit-1'],
  '2026-07-07': ['habit-1', 'habit-2'],
  '2026-07-08': ['habit-1', 'habit-2'],
  '2026-07-09': ['habit-1', 'habit-2'],
  '2026-07-10': ['habit-1'],
  '2026-07-11': ['habit-1', 'habit-2'],
  '2026-07-12': [],
  '2026-07-13': ['habit-1', 'habit-2'],
  '2026-07-14': ['habit-1', 'habit-2'],
  '2026-07-15': ['habit-1', 'habit-2'],
  '2026-07-16': ['habit-1'],
  '2026-07-17': ['habit-1', 'habit-2'],
  '2026-07-18': [],
  '2026-07-19': ['habit-1', 'habit-2'],
  '2026-07-20': ['habit-1', 'habit-2'],
  '2026-07-21': ['habit-1'],
  '2026-07-22': ['habit-1', 'habit-2'],
  '2026-07-23': ['habit-1', 'habit-2'],
  '2026-07-24': [],
  '2026-07-25': ['habit-1', 'habit-2'],
  '2026-07-26': ['habit-1', 'habit-2'],
  '2026-07-27': ['habit-1'],
  '2026-07-28': ['habit-1', 'habit-2'],
};

// 模拟习惯列表
const mockHabits = [
  { id: 'habit-1', name: '起床打卡', icon: '🛏️' },
  { id: 'habit-2', name: '读书', icon: '📚' },
];

interface DayData {
  date: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  status: 'all' | 'partial' | 'none' | 'empty';
}

interface Props {
  onBack?: () => void;
}

export default function HabitCalendarScreen({ onBack }: Props) {
  const insets = useSafeAreaInsets();
  const habits = useHabitStore(state => state.habits);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // 实际习惯数据（使用模拟数据）
  const allHabits = habits.length > 0 ? habits : mockHabits;

  // 获取日历数据
  const calendarData = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPadding = firstDay.getDay();

    const days: DayData[] = [];

    // 上月空白
    const prevMonth = new Date(year, month, 0);
    for (let i = startPadding - 1; i >= 0; i--) {
      days.push({
        date: prevMonth.getDate() - i,
        isCurrentMonth: false,
        isToday: false,
        status: 'empty',
      });
    }

    // 当月日期
    const today = new Date();
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayCheckIns = mockCheckIns[dateStr] || [];

      // 判断状态
      let status: DayData['status'] = 'empty';
      if (allHabits.length > 0) {
        if (dayCheckIns.length === allHabits.length) {
          status = 'all';
        } else if (dayCheckIns.length > 0) {
          status = 'partial';
        } else {
          status = 'none';
        }
      }

      const isToday = today.getFullYear() === year &&
        today.getMonth() === month &&
        today.getDate() === d;

      days.push({
        date: d,
        isCurrentMonth: true,
        isToday,
        status,
      });
    }

    // 补齐剩余格子
    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      days.push({
        date: d,
        isCurrentMonth: false,
        isToday: false,
        status: 'empty',
      });
    }

    return days;
  }, [currentMonth, allHabits]);

  // 统计信息
  const stats = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();

    let completedDays = 0;
    let totalDays = 0;
    let longestStreak = 0;
    let currentStreak = 0;

    for (let d = 1; d <= lastDay; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayCheckIns = mockCheckIns[dateStr] || [];

      if (allHabits.length > 0) {
        totalDays++;
        if (dayCheckIns.length === allHabits.length) {
          completedDays++;
          currentStreak++;
          longestStreak = Math.max(longestStreak, currentStreak);
        } else {
          currentStreak = 0;
        }
      }
    }

    const completionRate = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
    const medalsEarned = Math.floor(completedDays / 7); // 每7天获得一个勋章

    return {
      completionRate,
      longestStreak,
      medalsEarned,
      completedDays,
      totalDays,
    };
  }, [currentMonth, allHabits]);

  // 上一个月
  const goToPrevMonth = useCallback(() => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }, []);

  // 下一个月
  const goToNextMonth = useCallback(() => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  // 返回
  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
    } else {
      console.log('返回上一页');
    }
  }, [onBack]);

  // 点击日期
  const handleDatePress = useCallback((day: DayData) => {
    if (!day.isCurrentMonth || day.status === 'empty') return;

    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day.date).padStart(2, '0')}`;
    setSelectedDate(dateStr);
    setShowDetail(true);
  }, [currentMonth]);

  // 获取选中日期的打卡详情
  const selectedDateDetails = useMemo(() => {
    if (!selectedDate) return [];

    const dayCheckIns = mockCheckIns[selectedDate] || [];

    return allHabits.map(habit => ({
      ...habit,
      completed: dayCheckIns.includes(habit.id),
    }));
  }, [selectedDate, allHabits]);

  // 获取状态文字
  const getStatusText = (status: DayData['status']) => {
    switch (status) {
      case 'all': return '全部完成';
      case 'partial': return '部分完成';
      case 'none': return '全部未完成';
      default: return '无安排';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 头部 */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.headerButton} onPress={handleBack}>
          <Text style={styles.headerButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>习惯日历</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* 月份切换 */}
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={goToPrevMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>
          {currentMonth.getFullYear()}年 {MONTH_NAMES[currentMonth.getMonth()]}
        </Text>
        <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
          <Text style={styles.navButtonText}>→</Text>
        </TouchableOpacity>
      </View>

      {/* 日历主体 */}
      <Card style={styles.calendarCard}>
        {/* 星期标题 */}
        <View style={styles.weekRow}>
          {WEEK_DAYS.map((day, index) => (
            <View key={index} style={styles.weekDayCell}>
              <Text style={[
                styles.weekDayText,
                index === 0 && styles.weekendText,
                index === 6 && styles.weekendText,
              ]}>
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* 日期网格 */}
        <View style={styles.datesGrid}>
          {calendarData.map((day, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dateCell,
                day.isCurrentMonth && styles.dateCellActive,
                day.status === 'all' && styles.dateCellAll,
                day.status === 'partial' && styles.dateCellPartial,
                day.status === 'none' && styles.dateCellNone,
                day.status === 'empty' && styles.dateCellEmpty,
                day.isToday && styles.dateCellToday,
              ]}
              onPress={() => handleDatePress(day)}
              disabled={!day.isCurrentMonth || day.status === 'empty'}
            >
              <Text style={[
                styles.dateText,
                !day.isCurrentMonth && styles.dateTextDisabled,
                day.isToday && styles.dateTextToday,
                (day.status === 'all' || day.status === 'partial') && styles.dateTextLight,
              ]}>
                {day.date}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 图例 */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
            <Text style={styles.legendText}>全部完成</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.warning }]} />
            <Text style={styles.legendText}>部分完成</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
            <Text style={styles.legendText}>全部未完成</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.border }]} />
            <Text style={styles.legendText}>无安排</Text>
          </View>
        </View>
      </Card>

      {/* 底部统计 */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <View style={styles.progressRing}>
            <Text style={styles.progressText}>{stats.completionRate}%</Text>
          </View>
          <Text style={styles.statLabel}>本月完成率</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.longestStreak}</Text>
          <Text style={styles.statLabel}>最长连续天数</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.medalsEarned}</Text>
          <Text style={styles.statLabel}>获得勋章</Text>
        </View>
      </View>

      {/* 日期详情弹窗 */}
      <Modal
        visible={showDetail}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDetail(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDetail(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedDate}</Text>
              <TouchableOpacity onPress={() => setShowDetail(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              {selectedDateDetails.filter(d => d.completed).length}/{selectedDateDetails.length} 个习惯已完成
            </Text>
            <FlatList
              data={selectedDateDetails}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <View style={styles.habitItem}>
                  <Text style={styles.habitIcon}>{item.icon}</Text>
                  <Text style={styles.habitName}>{item.name}</Text>
                  <View style={[
                    styles.habitStatus,
                    item.completed ? styles.habitStatusDone : styles.habitStatusPending
                  ]}>
                    <Text style={styles.habitStatusText}>
                      {item.completed ? '✓ 已完成' : '○ 未完成'}
                    </Text>
                  </View>
                </View>
              )}
              style={styles.habitList}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonText: {
    fontSize: 24,
    color: theme.colors.text,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  headerPlaceholder: {
    width: 44,
  },

  // 月份切换
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
  },
  navButton: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
  },
  navButtonText: {
    fontSize: 20,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    minWidth: 120,
    textAlign: 'center',
  },

  // 日历卡片
  calendarCard: {
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  weekDayText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  weekendText: {
    color: theme.colors.danger,
  },

  // 日期网格
  datesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dateCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginVertical: 2,
  },
  dateCellActive: {
    backgroundColor: 'transparent',
  },
  dateCellAll: {
    backgroundColor: theme.colors.success,
  },
  dateCellPartial: {
    backgroundColor: theme.colors.warning,
  },
  dateCellNone: {
    backgroundColor: theme.colors.danger,
  },
  dateCellEmpty: {
    backgroundColor: 'transparent',
  },
  dateCellToday: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  dateText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  dateTextDisabled: {
    color: theme.colors.textLight,
  },
  dateTextToday: {
    fontWeight: '700',
  },
  dateTextLight: {
    color: '#FFFFFF',
  },

  // 图例
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },

  // 底部统计
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.cardBg,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: theme.colors.border,
    marginHorizontal: theme.spacing.md,
  },
  progressRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.highlight,
    borderWidth: 4,
    borderColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  // 弹窗
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  modalClose: {
    fontSize: 20,
    color: theme.colors.textSecondary,
    padding: theme.spacing.sm,
  },
  modalSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  habitList: {
    maxHeight: 300,
  },
  habitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  habitIcon: {
    fontSize: 24,
    marginRight: theme.spacing.md,
  },
  habitName: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text,
  },
  habitStatus: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.small,
  },
  habitStatusDone: {
    backgroundColor: theme.colors.successLight,
  },
  habitStatusPending: {
    backgroundColor: theme.colors.highlight,
  },
  habitStatusText: {
    fontSize: 13,
    color: theme.colors.text,
  },
});
