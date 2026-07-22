/**
 * 打卡日历页
 * 按月查看打卡完成情况，左右切换月份
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { CheckInCalendar } from '@/components/business';
import { useChildStore } from '@/store';
import { habitApi } from '@/api/habit';
import type { CalendarDay, MonthCalendar } from '@/api/habit';

const CHINESE_MONTHS = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];

export default function HabitCalendarPage() {
  const { currentChild } = useChildStore();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [calendar, setCalendar] = useState<MonthCalendar | null>(null);
  const [loading, setLoading] = useState(false);

  const loadCalendar = useCallback(async (y: number, m: number) => {
    if (!currentChild) return;
    setLoading(true);
    try {
      const res = await habitApi.getMonthCalendar(currentChild.id, y, m);
      if (res.data?.code === 0 && res.data.data) {
        setCalendar(res.data.data);
      }
    } catch (_) {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [currentChild]);

  useEffect(() => {
    loadCalendar(year, month);
  }, [year, month, loadCalendar]);

  const prevMonth = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
  };

  const goToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth() + 1);
  };

  // 统计当月完成天数
  const completedDays = calendar?.days.filter(d => d.isCompleted && d.isCurrentMonth).length ?? 0;
  const totalDays = calendar?.days.filter(d => d.isCurrentMonth).length ?? 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 月份切换头部 */}
        <View style={styles.monthNav}>
          <TouchableOpacity style={styles.navBtn} onPress={prevMonth}>
            <Text style={styles.navBtnText}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={goToday}>
            <Text style={styles.monthTitle}>
              {year}年 {CHINESE_MONTHS[month - 1]}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navBtn} onPress={nextMonth}>
            <Text style={styles.navBtnText}>›</Text>
          </TouchableOpacity>
        </View>

        {/* 统计摘要 */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{completedDays}</Text>
            <Text style={styles.statLabel}>本月打卡天数</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{totalDays}</Text>
            <Text style={styles.statLabel}>本月总天数</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>
              {totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0}%
            </Text>
            <Text style={styles.statLabel}>完成率</Text>
          </View>
        </View>

        {/* 日历 */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        ) : calendar ? (
          <CheckInCalendar
            year={calendar.year}
            month={calendar.month}
            days={calendar.days.map(d => ({
              day: d.day,
              date: d.date,
              checkInStatus: d.isCompleted
                ? ('completed' as const)
                : (d.isCurrentMonth ? 'pending' as const : undefined),
              isCurrentMonth: d.isCurrentMonth,
              isToday: d.isToday,
            }))}
          />
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>暂无数据</Text>
          </View>
        )}

        {/* 图例说明 */}
        <View style={styles.legendCard}>
          <Text style={styles.legendTitle}>打卡说明</Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
              <Text style={styles.legendText}>已完成</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#007AFF' }]} />
              <Text style={styles.legendText}>今天</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#E0E0E0' }]} />
              <Text style={styles.legendText}>待打卡</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 24,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  navBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#333',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 24,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },
  loadingWrap: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyWrap: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  legendCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 13,
    color: '#666',
  },
});
