/**
 * 习惯详情页面
 * 展示单个习惯的完整信息和打卡记录
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card, StatusBadge } from '../../components/common';
import { useHabitStore } from '../../store/useHabitStoreV2';
import type { CheckInRecord, HabitStatus } from '../../types/state.types';

// 状态配置
const STATUS_CONFIG: Record<HabitStatus, { label: string; badgeType: 'success' | 'warning' | 'info' | 'danger' }> = {
  active: { label: '进行中', badgeType: 'success' },
  paused: { label: '已暂停', badgeType: 'warning' },
  completed: { label: '已完成', badgeType: 'info' },
  expired: { label: '已过期', badgeType: 'danger' },
};

// 模拟打卡记录
const mockCheckIns: CheckInRecord[] = [
  { id: '1', habitId: '1', date: '2026-07-28', time: '07:32', note: '今天起床很乖！' },
  { id: '2', habitId: '1', date: '2026-07-27', time: '07:45', note: '' },
  { id: '3', habitId: '1', date: '2026-07-26', time: '07:30', note: '比昨天早了！' },
  { id: '4', habitId: '1', date: '2026-07-25', time: '08:00', note: '' },
  { id: '5', habitId: '1', date: '2026-07-24', time: '07:55', note: '周末也坚持了' },
];

// 星期标题
const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

// 月份名称
const MONTH_NAMES = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'
];

interface Props {
  habitId: string;
}

export default function HabitDetailScreen({ habitId }: Props) {
  const insets = useSafeAreaInsets();
  const getHabitById = useHabitStore(state => state.getHabitById);
  const habit = getHabitById(habitId);

  const [currentMonth, setCurrentMonth] = useState(new Date());

  // 获取当前习惯
  const habitData = habit;

  // 统计信息
  const stats = useMemo(() => {
    if (!habitData) return null;

    const completedInMonth = mockCheckIns.filter(c => c.habitId === habitId).length;
    const totalDays = habitData.totalDays;
    const progressPercent = Math.round((habitData.completedDays / totalDays) * 100);

    return {
      completedDays: habitData.completedDays,
      totalDays,
      progressPercent,
      longestStreak: habitData.streak,
    };
  }, [habitData, habitId]);

  // 获取日历数据
  const calendarData = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // 第一天
    const firstDay = new Date(year, month, 1);
    // 最后一天
    const lastDay = new Date(year, month + 1, 0);

    // 补齐开始位置的空白
    const startPadding = firstDay.getDay();

    // 日期数组
    const days: { date: number; isCurrentMonth: boolean; isToday: boolean; isCompleted: boolean }[] = [];

    // 上月空白
    for (let i = 0; i < startPadding; i++) {
      const prevDate = new Date(year, month, -startPadding + i + 1);
      days.push({
        date: prevDate.getDate(),
        isCurrentMonth: false,
        isToday: false,
        isCompleted: false,
      });
    }

    // 当月日期
    const today = new Date();
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

      const isCompleted = mockCheckIns.some(c => c.date === dateStr);
      const isToday = date.toDateString() === today.toDateString();

      days.push({
        date: d,
        isCurrentMonth: true,
        isToday,
        isCompleted,
      });
    }

    return days;
  }, [currentMonth, habitId]);

  // 打卡记录
  const checkInRecords = useMemo(() => {
    return mockCheckIns.filter(c => c.habitId === habitId);
  }, [habitId]);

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
    console.log('返回习惯列表');
  }, []);

  // 编辑
  const handleEdit = useCallback(() => {
    console.log('编辑习惯');
  }, []);

  // 暂停/恢复
  const handleTogglePause = useCallback(() => {
    console.log('切换暂停状态');
    Alert.alert('提示', '习惯状态已切换');
  }, []);

  // 删除
  const handleDelete = useCallback(() => {
    Alert.alert(
      '确定要删除这个习惯吗？',
      '删除后无法恢复，所有打卡记录将被清除。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            console.log('删除习惯：', habitId);
            console.log('返回习惯列表');
          },
        },
      ]
    );
  }, [habitId]);

  // 点击日期
  const handleDatePress = useCallback((date: { date: number; isCurrentMonth: boolean; isToday: boolean; isCompleted: boolean }) => {
    if (!date.isCurrentMonth) return;
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(date.date).padStart(2, '0')}`;
    const record = mockCheckIns.find(c => c.date === dateStr);
    if (record) {
      Alert.alert('打卡详情', `打卡时间：${record.time}\n备注：${record.note || '无'}`);
    } else if (date.isToday) {
      Alert.alert('提示', '今天还没有打卡哦');
    } else {
      Alert.alert('提示', `${dateStr} 未打卡`);
    }
  }, [currentMonth]);

  if (!habitData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>习惯不存在</Text>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.errorLink}>返回</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig = STATUS_CONFIG[habitData.status];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 头部 */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.headerButton} onPress={handleBack}>
          <Text style={styles.headerButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{habitData.name}</Text>
        <TouchableOpacity style={styles.headerButton} onPress={handleEdit}>
          <Text style={styles.headerButtonText}>✏️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 习惯概览卡片 */}
        <Card style={styles.overviewCard}>
          <View style={styles.overviewHeader}>
            <Text style={styles.habitIcon}>{habitData.icon}</Text>
            <View style={styles.overviewInfo}>
              <Text style={styles.habitName}>{habitData.name}</Text>
              <Text style={styles.habitMeta}>
                {habitData.frequency === 'daily' ? '每天' : habitData.frequency === 'weekly' ? '每周' : '自定义'} {habitData.time}
              </Text>
            </View>
            <StatusBadge type={statusConfig.badgeType} text={statusConfig.label} />
          </View>
          <View style={styles.streakContainer}>
            <Text style={styles.streakIcon}>🔥</Text>
            <Text style={styles.streakText}>连续 {habitData.streak} 天</Text>
          </View>
        </Card>

        {/* 打卡日历 */}
        <Card style={styles.calendarCard}>
          <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={goToPrevMonth}>
              <Text style={styles.calendarNav}>←</Text>
            </TouchableOpacity>
            <Text style={styles.calendarTitle}>
              {currentMonth.getFullYear()}年 {MONTH_NAMES[currentMonth.getMonth()]}
            </Text>
            <TouchableOpacity onPress={goToNextMonth}>
              <Text style={styles.calendarNav}>→</Text>
            </TouchableOpacity>
          </View>

          {/* 星期标题 */}
          <View style={styles.weekRow}>
            {WEEK_DAYS.map((day, index) => (
              <View key={index} style={styles.weekDayCell}>
                <Text style={styles.weekDayText}>{day}</Text>
              </View>
            ))}
          </View>

          {/* 日期网格 */}
          <View style={styles.datesGrid}>
            {calendarData.map((day, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.dateCell, !day.isCurrentMonth && styles.dateCellDisabled]}
                onPress={() => handleDatePress(day)}
                disabled={!day.isCurrentMonth}
              >
                <Text style={[
                  styles.dateText,
                  day.isToday && styles.dateTextToday,
                ]}>
                  {day.date}
                </Text>
                {day.isCurrentMonth && (
                  <View style={[
                    styles.dateDot,
                    day.isCompleted ? styles.dateDotCompleted : day.isToday ? styles.dateDotToday : styles.dateDotPending,
                  ]} />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* 图例 */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.dateDotCompleted]} />
              <Text style={styles.legendText}>已完成</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.dateDotToday]} />
              <Text style={styles.legendText}>今天</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.dateDotPending]} />
              <Text style={styles.legendText}>未完成</Text>
            </View>
          </View>
        </Card>

        {/* 统计信息 */}
        {stats && (
          <Card style={styles.statsCard}>
            <Text style={styles.statsTitle}>📊 本月统计</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.completedDays}</Text>
                <Text style={styles.statLabel}>已完成天数</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.progressPercent}%</Text>
                <Text style={styles.statLabel}>完成率</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.longestStreak}</Text>
                <Text style={styles.statLabel}>最长连续</Text>
              </View>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${stats.progressPercent}%` }]} />
              </View>
              <Text style={styles.progressText}>{stats.completedDays}/{stats.totalDays}天</Text>
            </View>
          </Card>
        )}

        {/* 打卡记录 */}
        <View style={styles.recordsSection}>
          <Text style={styles.sectionTitle}>📝 打卡记录</Text>
          {checkInRecords.length > 0 ? (
            <>
              {checkInRecords.slice(0, 5).map((record) => (
                <Card key={record.id} style={styles.recordCard}>
                  <View style={styles.recordHeader}>
                    <Text style={styles.recordDate}>{record.date}</Text>
                    <Text style={styles.recordTime}>{record.time}</Text>
                  </View>
                  {record.note && (
                    <Text style={styles.recordNote}>{record.note}</Text>
                  )}
                </Card>
              ))}
              {checkInRecords.length > 5 && (
                <TouchableOpacity style={styles.viewMoreButton}>
                  <Text style={styles.viewMoreText}>查看更多</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <Card style={styles.emptyRecords}>
              <Text style={styles.emptyText}>还没有打卡记录</Text>
            </Card>
          )}
        </View>
      </ScrollView>

      {/* 底部操作按钮 */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + theme.spacing.md }]}>
        <TouchableOpacity style={styles.actionButton} onPress={handleEdit}>
          <Text style={styles.actionButtonText}>✏️ 编辑习惯</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButtonSecondary} onPress={handleTogglePause}>
          <Text style={styles.actionButtonSecondaryText}>
            {habitData.status === 'paused' ? '▶️ 恢复习惯' : '⏸️ 暂停习惯'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>🗑️ 删除习惯</Text>
        </TouchableOpacity>
      </View>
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
    fontSize: 20,
    color: theme.colors.text,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },

  // 概览卡片
  overviewCard: {
    marginBottom: theme.spacing.lg,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  habitIcon: {
    fontSize: 48,
    marginRight: theme.spacing.md,
  },
  overviewInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 4,
  },
  habitMeta: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  streakIcon: {
    fontSize: 20,
    marginRight: theme.spacing.xs,
  },
  streakText: {
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '600',
  },

  // 日历卡片
  calendarCard: {
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  calendarNav: {
    fontSize: 24,
    color: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
  },
  calendarTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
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
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  datesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dateCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCellDisabled: {
    opacity: 0.3,
  },
  dateText: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 4,
  },
  dateTextToday: {
    fontWeight: '700',
    color: theme.colors.primary,
  },
  dateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dateDotCompleted: {
    backgroundColor: theme.colors.success,
  },
  dateDotToday: {
    backgroundColor: theme.colors.primary,
  },
  dateDotPending: {
    backgroundColor: theme.colors.textLight,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.xl,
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
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  // 统计卡片
  statsCard: {
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    minWidth: 60,
    textAlign: 'right',
  },

  // 打卡记录
  recordsSection: {
    marginTop: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  recordCard: {
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  recordDate: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
  },
  recordTime: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  recordNote: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  emptyRecords: {
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  viewMoreButton: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  viewMoreText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '500',
  },

  // 底部操作
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  actionButton: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionButtonSecondary: {
    height: 48,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  actionButtonSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  deleteButtonText: {
    fontSize: 14,
    color: theme.colors.danger,
    textAlign: 'center',
    paddingVertical: theme.spacing.sm,
  },

  // 错误状态
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  errorLink: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '500',
  },
});
