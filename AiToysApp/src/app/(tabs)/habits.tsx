/**
 * 习惯打卡列表页
 *
 * 功能：
 * - 今日打卡进度卡片
 * - 今日应完成任务列表（按 repeatRule 过滤）
 * - 全部任务列表（可拖拽排序）
 * - 暂停/启用任务
 * - 删除任务
 * - 创建/编辑任务
 * - 日历打卡视图入口
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useChildStore, useHabitStore, alert } from '@/store';
import { HabitCard } from '@/components/business';
import { isTaskDueToday } from '@/api/habit';
import type { TaskListItem, TodayTaskItem } from '@/api/habit';
import { CheckInCalendar } from '@/components/business';
import { habitApi } from '@/api/habit';
import type { CalendarDay } from '@/api/habit';

const ITEM_HEIGHT = 88;

export default function HabitsScreen() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const {
    tasks,
    todayTasks,
    todayCheckInMap,
    isLoading,
    isSubmitting,
    fetchTasks,
    pauseTask,
    resumeTask,
    deleteTask,
    checkIn,
    sortTasks,
  } = useHabitStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth() + 1);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (currentChild) {
        fetchTasks(currentChild.id);
      }
    }, [currentChild?.id]),
  );

  const handleRefresh = async () => {
    if (!currentChild) return;
    setRefreshing(true);
    await fetchTasks(currentChild.id);
    setRefreshing(false);
  };

  const handleCheckIn = async (taskId: number) => {
    const ok = await checkIn(taskId);
    if (ok) {
      alert.show('打卡成功', '积分已到账，继续保持！');
    }
  };

  const handleTogglePause = async (task: TaskListItem) => {
    if (task.status === 1) {
      await pauseTask(task.id);
    } else if (task.status === 2) {
      await resumeTask(task.id);
    }
  };

  const handleDelete = (task: TaskListItem) => {
    Alert.alert(
      '删除任务',
      `确定删除「${task.taskName}」吗？删除后不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteTask(task.id);
            if (ok) {
              alert.show('已删除', `「${task.taskName}」已删除`);
            }
          },
        },
      ],
    );
  };

  const handleSortEnd = async (reordered: TaskListItem[]) => {
    await sortTasks(reordered.map((t) => t.id));
  };

  const loadCalendarData = useCallback(async (y: number, m: number) => {
    if (!currentChild) return;
    setLoadingCalendar(true);
    try {
      const res = await habitApi.getMonthCalendar(currentChild.id, y, m);
      if (res.data?.code === 0 && res.data.data) {
        setCalendarDays(res.data.data.days);
        setCalendarYear(y);
        setCalendarMonth(m);
      }
    } catch (_) { /* ignore */ }
    finally { setLoadingCalendar(false); }
  }, [currentChild]);

  const toggleCalendar = () => {
    if (!showCalendar) {
      loadCalendarData(calendarYear, calendarMonth);
    }
    setShowCalendar(v => !v);
  };

  const prevCalendarMonth = () => {
    const d = new Date(calendarYear, calendarMonth - 2, 1);
    loadCalendarData(d.getFullYear(), d.getMonth() + 1);
  };

  const nextCalendarMonth = () => {
    const d = new Date(calendarYear, calendarMonth, 1);
    loadCalendarData(d.getFullYear(), d.getMonth() + 1);
  };

  const displayTasks = showAll ? tasks : tasks.filter(t => isTaskDueToday(t));

  const completedCount = Object.values(todayCheckInMap).filter(
    (s) => s === 'completed',
  ).length;

  const todayTotal = tasks.filter(t => isTaskDueToday(t)).length;
  const progress = todayTotal > 0 ? (completedCount / todayTotal) * 100 : 0;

  if (!currentChild) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerEmoji}>👶</Text>
        <Text style={styles.centerText}>请先在「我的」中绑定儿童账号</Text>
        <TouchableOpacity
          style={styles.centerBtn}
          onPress={() => router.push('/ChildSelect')}
        >
          <Text style={styles.centerBtnText}>去绑定</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* 今日进度卡片 */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>今日打卡</Text>
            <View style={styles.progressHeaderRight}>
              <Text style={styles.progressDate}>
                {new Date().toLocaleDateString('zh-CN', {
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long',
                })}
              </Text>
              <TouchableOpacity style={styles.calendarToggle} onPress={toggleCalendar}>
                <Text style={styles.calendarToggleText}>
                  {showCalendar ? '收起' : '📅'} 日历
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.progressCenter}>
            <Text style={styles.progressNumber}>
              {completedCount}
              <Text style={styles.progressTotal}> / {todayTotal}</Text>
            </Text>
            <Text style={styles.progressLabel}>已完成</Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progress)}%` },
              ]}
            />
          </View>
          <Text style={styles.progressHint}>
            {progress >= 100
              ? '🎉 太棒了！今日任务全部完成'
              : `还差 ${todayTotal - completedCount} 项，继续加油`}
          </Text>
        </View>

        {/* 日历打卡视图 */}
        {showCalendar && (
          <View style={styles.calendarSection}>
            <View style={styles.calendarNav}>
              <TouchableOpacity onPress={prevCalendarMonth} style={styles.calNavBtn}>
                <Text style={styles.calNavBtnText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.calNavTitle}>{calendarYear}年{calendarMonth}月</Text>
              <TouchableOpacity onPress={nextCalendarMonth} style={styles.calNavBtn}>
                <Text style={styles.calNavBtnText}>›</Text>
              </TouchableOpacity>
            </View>
            {loadingCalendar ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <ActivityIndicator color="#007AFF" />
              </View>
            ) : (
              <CheckInCalendar
                year={calendarYear}
                month={calendarMonth}
                days={calendarDays.map(d => ({
                  day: d.day,
                  date: d.date,
                  checkInStatus: d.isCompleted
                    ? ('completed' as const)
                    : (d.isCurrentMonth ? 'pending' as const : undefined),
                  isCurrentMonth: d.isCurrentMonth,
                  isToday: d.isToday,
                }))}
              />
            )}
          </View>
        )}

        {/* 今日任务列表 */}
        {todayTasks.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>今日任务</Text>
              {tasks.length > todayTasks.length && (
                <TouchableOpacity onPress={() => setShowAll(!showAll)}>
                  <Text style={styles.toggleText}>
                    {showAll ? '只看今日' : `查看全部 (${tasks.length})`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {todayTasks.map((task) => (
              <HabitCard
                key={task.id}
                task={task}
                checkInStatus={task.checkInStatus}
                onCheckIn={
                  task.checkInStatus !== 'completed' && !isSubmitting
                    ? () => handleCheckIn(task.id)
                    : undefined
                }
                onPress={() =>
                  router.push(`/HabitTask/${task.id}`)
                }
              />
            ))}
          </View>
        )}

        {/* 全部任务（排序模式） */}
        {showAll && tasks.length > 1 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>全部任务</Text>
              <Text style={styles.dragHint}>👆 长按拖拽排序</Text>
            </View>

            <DraggableTaskList
              tasks={tasks}
              checkInMap={todayCheckInMap}
              onSortEnd={handleSortEnd}
              onCheckIn={handleCheckIn}
              onTogglePause={handleTogglePause}
              onDelete={handleDelete}
              onEdit={(task) => router.push(`/HabitTask/${task.id}`)}
            />
          </View>
        )}

        {/* 空状态 */}
        {!showAll && tasks.length === 0 && !isLoading && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyTitle}>还没有习惯任务</Text>
            <Text style={styles.emptyDesc}>
              创建任务，帮孩子养成好习惯
            </Text>
          </View>
        )}
      </ScrollView>

      {/* 添加按钮 */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => router.push('/HabitTask/create')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============ 拖拽任务列表 ============

interface DraggableTaskListProps {
  tasks: TaskListItem[];
  checkInMap: Record<number, string>;
  onSortEnd: (tasks: TaskListItem[]) => void;
  onCheckIn: (id: number) => void;
  onTogglePause: (task: TaskListItem) => void;
  onDelete: (task: TaskListItem) => void;
  onEdit: (task: TaskListItem) => void;
}

function DraggableTaskList({
  tasks,
  checkInMap,
  onSortEnd,
  onCheckIn,
  onTogglePause,
  onDelete,
  onEdit,
}: DraggableTaskListProps) {
  const [localTasks, setLocalTasks] = useState(tasks);

  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  return (
    <DraggableList
      data={localTasks}
      keyExtractor={(t) => String(t.id)}
      renderItem={(task) => (
        <SwipeableTaskRow
          task={task}
          checkInStatus={checkInMap[task.id] as any}
          onCheckIn={() => onCheckIn(task.id)}
          onTogglePause={() => onTogglePause(task)}
          onDelete={() => onDelete(task)}
          onEdit={() => onEdit(task)}
        />
      )}
      onDragEnd={(reordered) => {
        setLocalTasks(reordered);
        onSortEnd(reordered);
      }}
      itemHeight={88}
      gap={0}
    />
  );
}

// ============ 任务操作行（带滑动菜单）============

interface SwipeableTaskRowProps {
  task: TaskListItem;
  checkInStatus?: string;
  onCheckIn: () => void;
  onTogglePause: () => void;
  onDelete: () => void;
  onEdit: () => void;
}

function SwipeableTaskRow({
  task,
  checkInStatus,
  onCheckIn,
  onTogglePause,
  onDelete,
  onEdit,
}: SwipeableTaskRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isCompleted = checkInStatus === 'completed';

  const closeMenu = () => setMenuOpen(false);
  const toggleMenu = () => setMenuOpen((v) => !v);

  return (
    <View style={swStyles.container}>
      {/* 操作按钮（Menu 打开时显示在左侧） */}
      {menuOpen && (
        <View style={swStyles.actions}>
          <TouchableOpacity
            style={[swStyles.action, swStyles.actionEdit]}
            onPress={() => { closeMenu(); onEdit(); }}
          >
            <Text style={swStyles.actionText}>编辑</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[swStyles.action, swStyles.actionPause]}
            onPress={() => { closeMenu(); onTogglePause(); }}
          >
            <Text style={swStyles.actionText}>
              {task.status === 1 ? '暂停' : '启用'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[swStyles.action, swStyles.actionDelete]}
            onPress={() => { closeMenu(); onDelete(); }}
          >
            <Text style={swStyles.actionText}>删除</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 主卡片 */}
      <TouchableOpacity
        style={[swStyles.card, menuOpen && swStyles.cardActive]}
        onPress={() => (menuOpen ? closeMenu() : onCheckIn())}
        onLongPress={toggleMenu}
        activeOpacity={0.9}
      >
        <HabitCard
          task={task}
          checkInStatus={checkInStatus as any}
          onCheckIn={!isCompleted && !menuOpen ? onCheckIn : undefined}
        />
      </TouchableOpacity>
    </View>
  );
}

const swStyles = StyleSheet.create({
  container: {
    position: 'relative',
    marginBottom: 12,
  },
  actions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 12,
    overflow: 'hidden',
  },
  action: {
    width: 68,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionEdit: {
    backgroundColor: '#007AFF',
  },
  actionPause: {
    backgroundColor: '#FF9500',
  },
  actionDelete: {
    backgroundColor: '#FF3B30',
  },
  actionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#F5F7FA',
    borderRadius: 12,
  },
  cardActive: {
    opacity: 0.9,
  },
});

// ============ 样式 ============

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 100,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F7FA',
  },
  centerEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  centerText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  centerBtn: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  centerBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  progressCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  progressDate: {
    fontSize: 12,
    color: '#999',
  },
  progressHeaderRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  calendarToggle: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#E8F0FF',
    borderRadius: 10,
  },
  calendarToggleText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  calendarSection: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calNavBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calNavBtnText: {
    fontSize: 24,
    color: '#007AFF',
    fontWeight: '300',
  },
  calNavTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  progressCenter: {
    alignItems: 'center',
    marginBottom: 12,
  },
  progressNumber: {
    fontSize: 44,
    fontWeight: '800',
    color: '#007AFF',
  },
  progressTotal: {
    fontSize: 24,
    fontWeight: '400',
    color: '#CCC',
  },
  progressLabel: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  progressHint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  section: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  toggleText: {
    fontSize: 13,
    color: '#007AFF',
  },
  dragHint: {
    fontSize: 12,
    color: '#AAA',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: '300',
    marginTop: -2,
  },
});

// 内联导入 DraggableList（避免循环 import）
import { DraggableList } from '@/components/business';
