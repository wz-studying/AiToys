/**
 * 习惯日历页（独立全屏）
 *
 * 路由：/habit/calendar
 *
 * 与 CalendarTab 区别：
 *  - CalendarTab 是 Habit 主页内的 Tab 组件
 *  - 本页是独立的全屏页面，承载更丰富内容：
 *    · 顶部导航（返回 + 标题 + 月份切换）
 *    · 月历（复用 MonthCalendarView）
 *    · 点击日期 → Modal 弹当天详情（区别于 Tab 跳 /habit/day/[date]）
 *    · 底部统计（完成率进度环 + 最长连续 + 当月勋章数）
 *    · 图例
 *
 * 数据来源：
 *  - useMonthCalendar(childId) → API + mock 兜底
 *  - useHabitStore.tasks → 当天习惯列表 + 状态
 *
 * 字段映射：
 *  - day.status     ↔ habit_record 聚合状态（completed/partial/missed/future）
 *  - monthRate      ↔ MonthCalendar.completionRate
 *  - streakLongest  ↔ 月内最长连续（本地扫一遍）
 *  - medalCount     ↔ 当月完成勋章（按连续天数 ≥21/7 计数，本地规则）
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useHabitStore } from '@/store';
import { CustomModal } from '@/components/common/modal';
import { ProgressRing } from '@/components/common/progressRing';
import { useMonthCalendar } from './hooks/useMonthCalendar';
import {
  MonthCalendarView,
  CalendarHeader,
} from './components/monthCalendar';
import { habitStyles } from './styles';
import { palette, spacing, radius, fontSize, fontWeight } from '@/styles/designTokens';
import { HABIT } from '@/constants/messages';

// ---------- Helpers ----------
function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

export default function HabitCalendar() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { tasks } = useHabitStore();
  const { data, loading, refreshing, error, goPrevMonth, goNextMonth, refresh } =
    useMonthCalendar(childId);

  // Modal: 当天详情
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const closeDetail = useCallback(() => setDetailDate(null), []);

  // ---- 派生：当天习惯列表 + 状态 ----
  const dayDetail = useMemo(() => {
    if (!detailDate || !data) return [];
    const day = data.days.find(d => d.date === detailDate);
    if (!day) return [];
    return tasks.map(t => ({
      id: t.id,
      name: t.taskName,
      icon: t.taskName.match(/^[\p{Emoji}]/u)?.[0] ?? '📌',
      completed: ((day as any).taskIds ?? []).includes(t.id),
    }));
  }, [detailDate, data, tasks]);

  // ---- 派生：最长连续 ----
  const longestStreak = useMemo(() => {
    if (!data) return 0;
    let max = 0;
    let cur = 0;
    for (const d of data.days) {
      // 仅统计当月已过去的天
      if (d.status === 'future' || d.status === 'pending') continue;
      // 完成类（completed/partial）都算"有打卡"
      if (d.status === 'completed' || d.status === 'partial') {
        cur += 1;
        if (cur > max) max = cur;
      } else if (d.status === 'missed') {
        cur = 0;
      }
    }
    return max;
  }, [data]);

  // ---- 派生：当月勋章 ----
  // 规则：每完成 7 天 → 1 枚小星星；每完成 21 天 → 1 枚铜勋章；30 天 → 银；90 天 → 金
  // 本页只看当月，所以按当月完成天数粗估勋章数
  const medalCount = useMemo(() => {
    if (!data) return 0;
    const completed = data.days.filter(d => d.status === 'completed').length;
    let count = 0;
    if (completed >= 7) count += 1;
    if (completed >= 21) count += 1;
    if (completed >= 30) count += 1;
    return count;
  }, [data]);

  // ---- 渲染 ----
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header onBack={() => router.back()} title="习惯日历" />
        <View style={styles.center}>
          <Text style={styles.loadingText}>加载中…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.container}>
        <Header onBack={() => router.back()} title="习惯日历" />
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>📅</Text>
          <Text style={styles.emptyText}>日历加载失败</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={refresh}>
            <Text style={styles.retryBtnText}>重新加载</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { year, month, completionRate, completedDays, totalDays } = data;
  const percent = Math.round(completionRate * 100);

  return (
    <SafeAreaView style={styles.container}>
      <Header onBack={() => router.back()} title="习惯日历" />

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={undefined}
      >
        {/* 月历卡 */}
        <View style={styles.calendarCardWrap}>
          <View style={habitStyles.calendarCard}>
            <CalendarHeader
              year={year}
              month={month}
              onPrev={goPrevMonth}
              onNext={goNextMonth}
            />
            <MonthCalendarView
              data={data}
              onPressDate={(date: string) => setDetailDate(date)}
            />
          </View>
        </View>

        {/* 底部统计：完成率 + 最长连续 + 勋章数 */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>月度统计</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <ProgressRing {...({ progress: percent, size: 64 } as any)}>
              </ProgressRing>
              <Text style={styles.statLabel}>完成率</Text>
              <Text style={styles.statSub}>{completedDays}/{totalDays} 天</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statBigNumber}>{longestStreak}</Text>
              <Text style={styles.statLabel}>最长连续</Text>
              <Text style={styles.statSub}>天</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statBigNumber}>🏅 {medalCount}</Text>
              <Text style={styles.statLabel}>本月勋章</Text>
              <Text style={styles.statSub}>已解锁</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* 当天详情 Modal */}
      <CustomModal
        visible={!!detailDate}
        onClose={closeDetail}
        title={detailDate ? `📅 ${detailDate}` : ''}
      >
        {dayDetail.length === 0 ? (
          <Text style={styles.modalEmpty}>当天没有习惯安排</Text>
        ) : (
          <View>
            {dayDetail.map(d => (
              <View key={d.id} style={styles.modalRow}>
                <Text style={styles.modalIcon}>{d.icon}</Text>
                <Text style={styles.modalName} numberOfLines={1}>
                  {d.name.replace(/^[\p{Emoji}]/u, '').trim() || d.name}
                </Text>
                <Text style={d.completed ? styles.modalDone : styles.modalMissed}>
                  {d.completed ? '✅ 已完成' : '⚪ 未完成'}
                </Text>
              </View>
            ))}
          </View>
        )}
      </CustomModal>
    </SafeAreaView>
  );
}

// ============== 顶部导航 ==============
function Header({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.headerIcon}>
        <Text style={styles.headerBack}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 32 }} />
    </View>
  );
}

// ============== Styles ==============
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg.page },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  headerIcon: { width: 32, alignItems: 'flex-start' },
  headerBack: { fontSize: 24, color: palette.text.primary },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
    marginHorizontal: spacing.sm,
  },

  body: { paddingBottom: spacing.lg },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  loadingText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
  emptyText: {
    fontSize: fontSize.base,
    color: palette.text.secondary,
    marginBottom: spacing.md,
  },
  retryBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    backgroundColor: palette.brand,
    borderRadius: radius.card,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },

  calendarCardWrap: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },

  statsCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  statsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: palette.border.light,
    marginHorizontal: 4,
  },
  statBigNumber: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: palette.text.secondary,
    marginTop: 4,
  },
  statSub: {
    fontSize: 10,
    color: palette.text.tertiary,
    marginTop: 2,
  },

  modalEmpty: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  modalIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  modalName: {
    flex: 1,
    fontSize: fontSize.sm,
    color: palette.text.primary,
  },
  modalDone: {
    fontSize: 12,
    color: '#52C41A',
    fontWeight: '500',
  },
  modalMissed: {
    fontSize: 12,
    color: palette.text.secondary,
  },
});
