/**
 * 习惯详情页（单习惯）
 *
 * 路由：/habit/detail/[id]
 *
 * 数据来源：
 *  - useHabitStore.getHabitById(id)  // 习惯基本信息
 *  - 本地 mock：monthCheckins（YYYY-MM-DD → true/false）+ recentRecords
 *
 * 结构：
 *  1. 顶部导航：返回 + 习惯名 + 编辑按钮
 *  2. 概览卡片：大 Emoji + 名称 + 频率 + 状态 + 连续天数
 *  3. 月历视图：7×6 网格 + 状态颜色 + 月份切换
 *  4. 统计信息：本月完成率 / 最长连续
 *  5. 打卡记录列表
 *  6. 底部操作：编辑 / 暂停恢复 / 删除
 *
 * 字段映射：
 *  - id          ↔ habit_task.id
 *  - taskName    ↔ habit_task.task_name
 *  - remindTime  ↔ habit_task.remind_time (HH:mm:ss)
 *  - repeatType  ↔ habit_task.repeat_type (1=每天 / 2=每周 / 3=每月)
 *  - status      ↔ habit_task.status (1=启用 / 2=暂停 / 3=作废)
 *
 * 打卡状态（任务规范）：
 *  - 🟢 已完成（绿色圆圈）
 *  - ⚪ 未完成（灰色圆圈）
 *  - 🔵 今天待完成（蓝色圆圈）
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useHabitStore, toast } from '@/store';
import { StatusBadge } from '@/components/common/statusBadge';
import { BottomAction } from '@/components/common/bottomAction';
import { theme } from '@/theme';
import {
  palette,
  spacing,
  radius,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';
import type { TaskListItem } from '@/api/habitTypes';

// ---------- Helpers ----------
const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}
function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function todayKey(): string {
  return dateKey(new Date());
}

/** 频率中文 */
function frequencyLabel(t: TaskListItem['repeatType']): string {
  switch (t) {
    case 1: return '每天';
    case 2: return '每周';
    case 3: return '每月';
    default: return '自定义';
  }
}
function formatRemindTime(t?: string | null): string {
  if (!t) return '';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

/** 状态枚举映射 */
type TaskState = 'active' | 'paused' | 'completed' | 'expired';
function mapStatus(s: TaskListItem['status']): TaskState {
  if (s === 1) return 'active';
  if (s === 2) return 'paused';
  if (s === 3) return 'expired';
  return 'active';
}
const STATUS_LABEL: Record<TaskState, { text: string; type: 'success' | 'warning' | 'danger' | 'info' }> = {
  active: { text: '进行中', type: 'success' },
  paused: { text: '已暂停', type: 'warning' },
  completed: { text: '已完成', type: 'info' },
  expired: { text: '已过期', type: 'danger' },
};

// ---------- Mock 打卡数据 ----------
/**
 * 任务规范要求"打卡数据先使用模拟数据"。
 * 规则：过去 30 天随机约 70% 完成（仅 demo 用，重启不变以保持稳定）
 */
function buildMockMonthCheckins(year: number, month: number, seed: number): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = new Date();
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month - 1, d);
    const key = dateKey(dt);
    if (dt > today) continue; // 未来不算
    // 用 seed 简单伪随机，保持同月稳定
    const r = ((seed * 9301 + d * 49297) % 233280) / 233280;
    map[key] = r < 0.7;
  }
  return map;
}

interface RecentRecord {
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  note?: string;
}

function buildMockRecentRecords(habitId: number): RecentRecord[] {
  // 用 id 作为 seed，简单稳定生成最近 10 条记录
  const list: RecentRecord[] = [];
  const today = new Date();
  const seed = habitId || 1;
  for (let i = 1; i <= 10; i++) {
    const r = ((seed * 31 + i * 7) % 100) / 100;
    if (r > 0.4) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const hh = 6 + ((seed + i) % 14);
      const mm = ((seed * i) % 60);
      list.push({
        date: dateKey(d),
        time: `${pad2(hh)}:${pad2(mm)}`,
        note: i % 3 === 0 ? '小智点评：今天比昨天早了 5 分钟！' : undefined,
      });
    }
  }
  return list;
}

// ---------- 日历网格 ----------
type DayCell = {
  date: Date;
  key: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isCompleted: boolean;
};

function buildMonthGrid(year: number, month: number, monthCheckins: Record<string, boolean>): DayCell[] {
  const cells: DayCell[] = [];
  const firstDay = new Date(year, month - 1, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = todayKey();

  // 从周日开始的 42 格：上月末 + 本月 + 下月初
  const start = new Date(year, month - 1, 1 - startWeekday);
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const k = dateKey(d);
    cells.push({
      date: d,
      key: k,
      isCurrentMonth: d.getMonth() === month - 1,
      isToday: k === today,
      isCompleted: !!monthCheckins[k],
    });
  }
  return cells;
}

// ============== 主页面 ==============
export default function HabitDetail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const idStr = params.id ?? '';
  const habitId = Number(idStr);

  const { tasks, getHabitById, pauseTask, resumeTask, deleteTask, isSubmitting } = useHabitStore();
  const habit = useMemo(
    () => (Number.isFinite(habitId) ? getHabitById(habitId) : undefined) ?? tasks.find(t => t.id === habitId),
    [habitId, getHabitById, tasks],
  );

  // ---- 月份状态 ----
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);

  const monthCheckins = useMemo(
    () => buildMockMonthCheckins(viewYear, viewMonth, habitId || 1),
    [viewYear, viewMonth, habitId],
  );

  const recentRecords = useMemo(
    () => (habit ? buildMockRecentRecords(habit.id) : []),
    [habit],
  );

  // ---- 派生 ----
  const status: TaskState = habit ? mapStatus(habit.status) : 'active';
  const statusMeta = STATUS_LABEL[status];

  const monthStats = useMemo(() => {
    const cells = buildMonthGrid(viewYear, viewMonth, monthCheckins);
    const inMonth = cells.filter(c => c.isCurrentMonth);
    const pastInMonth = inMonth.filter(c => c.date <= new Date());
    const total = pastInMonth.length;
    const completed = pastInMonth.filter(c => c.isCompleted).length;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    // 最长连续：按日期顺序扫一遍
    let max = 0;
    let cur = 0;
    pastInMonth.forEach(c => {
      if (c.isCompleted) {
        cur += 1;
        if (cur > max) max = cur;
      } else {
        cur = 0;
      }
    });
    return { total, completed, rate, longest: max };
  }, [viewYear, viewMonth, monthCheckins]);

  const currentStreak = useMemo(() => {
    // 从今天往回数连续完成天数
    const today = todayKey();
    if (!monthCheckins[today]) return 0;
    let n = 0;
    const d = new Date();
    while (true) {
      const k = dateKey(d);
      if (!monthCheckins[k]) break;
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }, [monthCheckins]);

  // ---- 顶部操作 ----
  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/habit' as any);
  }, [router]);

  const handleEdit = useCallback(() => {
    router.push(`/habit/edit/${habitId}` as any);
  }, [router, habitId]);

  const handleDatePress = useCallback((c: DayCell) => {
    if (!c.isCurrentMonth) return;
    Alert.alert(
      `${c.key}`,
      c.isCompleted ? '✅ 已完成打卡' : '⚪ 未完成',
      [{ text: '好的' }],
    );
  }, []);

  const handlePrevMonth = useCallback(() => {
    setViewMonth(prev => {
      if (prev === 1) {
        setViewYear(y => y - 1);
        return 12;
      }
      return prev - 1;
    });
  }, []);
  const handleNextMonth = useCallback(() => {
    setViewMonth(prev => {
      if (prev === 12) {
        setViewYear(y => y + 1);
        return 1;
      }
      return prev + 1;
    });
  }, []);

  const handleEditHabit = useCallback(() => {
    router.push(`/habit/edit/${habitId}` as any);
  }, [router, habitId]);

  const handleTogglePause = useCallback(async () => {
    if (!habit) return;
    if (habit.status === 1) {
      await pauseTask(habit.id);
      toast.info('已暂停');
    } else {
      await resumeTask(habit.id);
      toast.success('已恢复');
    }
  }, [habit, pauseTask, resumeTask]);

  const handleDelete = useCallback(() => {
    if (!habit) return;
    Alert.alert(
      '删除习惯',
      `确定要删除「${habit.taskName}」吗？删除后无法恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteTask(habit.id);
            if (ok) {
              toast.success('已删除');
              router.back();
            } else {
              toast.error('删除失败');
            }
          },
        },
      ],
    );
  }, [habit, deleteTask, router]);

  // ---- 渲染 ----
  if (!habit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            hitSlop={10}
            style={styles.headerIcon}
          >
            <Text style={styles.headerBack}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>习惯详情</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.emptyEmoji}>🌱</Text>
          </View>
          <Text style={styles.emptyTitle}>小智还在等小明的好习惯</Text>
          <Text style={styles.emptyText}>
            帮孩子设定一个小目标，一起见证成长的力量吧！
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => router.push('/habit/task/wizard' as any)}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyBtnText}>✨ 创建第一个习惯</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.emptyBtnSecondary}
            onPress={handleBack}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyBtnSecondaryText}>返回</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const cells = buildMonthGrid(viewYear, viewMonth, monthCheckins);

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          hitSlop={10}
          style={styles.headerIcon}
        >
          <Text style={styles.headerBack}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {habit.taskName}
        </Text>
        <TouchableOpacity
          onPress={handleEdit}
          hitSlop={10}
          style={styles.headerIcon}
        >
          <Text style={styles.headerEdit}>✏️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        {/* 概览卡片 */}
        <View style={styles.overviewCard}>
          <Text style={styles.overviewIcon}>
            {habit.taskName.match(/^[\p{Emoji}]/u)?.[0] ?? '📌'}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.overviewName}>{habit.taskName}</Text>
            <Text style={styles.overviewSub}>
              {frequencyLabel(habit.repeatType)}
              {formatRemindTime(habit.remindTime) ? ` ${formatRemindTime(habit.remindTime)}` : ''}
            </Text>
            <View style={styles.overviewBadgeRow}>
              <StatusBadge type={statusMeta.type} text={statusMeta.text} />
              {currentStreak > 0 && (
                <View style={styles.streakBadge}>
                  <Text style={styles.streakText}>🔥 连续 {currentStreak} 天</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* 月历 */}
        <View style={styles.calendarCard}>
          <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={handlePrevMonth} hitSlop={10}>
              <Text style={styles.calendarNav}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.calendarTitle}>
              {viewYear} 年 {viewMonth} 月
            </Text>
            <TouchableOpacity onPress={handleNextMonth} hitSlop={10}>
              <Text style={styles.calendarNav}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map(w => (
              <Text key={w} style={styles.weekdayCell}>{w}</Text>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {cells.map((c, idx) => {
              let dotColor: string = '#F3F4F6';
              if (c.isCompleted) dotColor = '#52C41A' as string; // 绿色
              else if (c.isToday) dotColor = '#4A90D9' as string; // 蓝色
              // 非本月灰显
              const dim = !c.isCurrentMonth;
              return (
                <TouchableOpacity
                  key={`${c.key}-${idx}`}
                  style={styles.dayCell}
                  activeOpacity={c.isCurrentMonth ? 0.7 : 1}
                  onPress={() => handleDatePress(c)}
                  disabled={!c.isCurrentMonth}
                >
                  <Text style={[styles.dayNum, dim && styles.dayNumDim]}>
                    {c.date.getDate()}
                  </Text>
                  <View style={[styles.dayDot, { backgroundColor: dotColor }]} />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 图例 */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#52C41A' }]} />
              <Text style={styles.legendText}>已完成</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4A90D9' }]} />
              <Text style={styles.legendText}>今天</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: palette.border.light }]} />
              <Text style={styles.legendText}>未完成</Text>
            </View>
          </View>
        </View>

        {/* 统计信息 */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>本月统计</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{monthStats.completed}</Text>
              <Text style={styles.statLabel}>已完成 / {monthStats.total} 天</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: palette.brand }]}>
                {monthStats.rate}%
              </Text>
              <Text style={styles.statLabel}>完成率</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{monthStats.longest}</Text>
              <Text style={styles.statLabel}>最长连续</Text>
            </View>
          </View>
          {/* 进度条 */}
          <View style={styles.progressBarOuter}>
            <View
              style={[
                styles.progressBarInner,
                { width: `${monthStats.rate}%` },
              ]}
            />
          </View>
        </View>

        {/* 打卡记录 */}
        <View style={styles.recordsCard}>
          <View style={styles.recordsHeader}>
            <Text style={styles.recordsTitle}>打卡记录</Text>
            <Text style={styles.recordsCount}>共 {recentRecords.length} 条</Text>
          </View>
          {recentRecords.length === 0 ? (
            <Text style={styles.recordsEmpty}>还没有打卡记录</Text>
          ) : (
            <>
              {recentRecords.slice(0, 5).map((r, idx) => (
                <View key={idx} style={styles.recordRow}>
                  <View style={styles.recordLeft}>
                    <Text style={styles.recordDate}>{r.date}</Text>
                    <Text style={styles.recordTime}>{r.time}</Text>
                  </View>
                  {r.note && (
                    <Text style={styles.recordNote} numberOfLines={1}>
                      💬 {r.note}
                    </Text>
                  )}
                </View>
              ))}
              {recentRecords.length > 5 && (
                <TouchableOpacity
                  style={styles.viewMoreBtn}
                  onPress={() => console.log('查看更多打卡记录')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewMoreText}>
                    查看更多（{recentRecords.length - 5} 条） →
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* 底部操作：编辑 / 暂停恢复 / 删除 */}
      <View style={styles.bottomActions}>
        <BottomAction
          text={status === 'paused' ? '▶ 恢复习惯' : '⏸ 暂停习惯'}
          onPress={handleTogglePause}
          type="default"
          disabled={isSubmitting}
        />
        <View style={{ height: spacing.sm }} />
        <BottomAction
          text="✏️ 编辑习惯"
          onPress={handleEditHabit}
          type="primary"
        />
        <View style={{ height: spacing.sm }} />
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          activeOpacity={0.85}
        >
          <Text style={styles.deleteBtnText}>🗑 删除习惯</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
  headerIcon: { width: 32, alignItems: 'center' },
  headerBack: { fontSize: 24, color: palette.text.primary },
  headerEdit: { fontSize: 18 },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
    marginHorizontal: spacing.sm,
  },

  body: { padding: spacing.md, paddingBottom: spacing.lg },

  overviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  overviewIcon: {
    fontSize: 64,
    marginRight: spacing.md,
  },
  overviewName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  overviewSub: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: spacing.sm,
  },
  overviewBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  streakBadge: {
    backgroundColor: '#FFF7E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8B5A00',
  },

  calendarCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  calendarNav: {
    fontSize: 24,
    color: palette.brand,
    fontWeight: '600',
    paddingHorizontal: 12,
  },
  calendarTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
    paddingVertical: 4,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 6,
  },
  dayNum: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
    marginBottom: 4,
  },
  dayNumDim: { color: palette.text.tertiary },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  legendText: {
    fontSize: 11,
    color: palette.text.secondary,
  },

  statsCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  statsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: palette.text.secondary,
  },
  progressBarOuter: {
    height: 8,
    backgroundColor: palette.border.light,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarInner: {
    height: 8,
    backgroundColor: palette.brand,
    borderRadius: 4,
  },

  recordsCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  recordsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  recordsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  recordsCount: {
    fontSize: 11,
    color: palette.text.secondary,
  },
  recordsEmpty: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  recordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordDate: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
    marginRight: spacing.md,
    minWidth: 90,
  },
  recordTime: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  recordNote: {
    flex: 1,
    fontSize: 11,
    color: palette.text.secondary,
    marginLeft: spacing.sm,
  },
  viewMoreBtn: {
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  viewMoreText: {
    fontSize: fontSize.sm,
    color: palette.brand,
  },

  bottomActions: {
    padding: spacing.md,
    backgroundColor: palette.bg.card,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  deleteBtn: {
    height: 44,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: palette.danger || '#FF4D4F',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },

  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
    lineHeight: 24,
  },
  emptyBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: palette.brand,
    borderRadius: radius.pill,
    marginBottom: spacing.sm,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  emptyBtnSecondary: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  emptyBtnSecondaryText: {
    color: palette.text.secondary,
    fontSize: fontSize.md,
  },
});