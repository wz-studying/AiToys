/**
 * 今日打卡页
 * 展示今日待完成任务列表，支持打卡操作
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/common';
import { CheckInConfirmModal } from '@/components/business';
import { useHabitStore, useChildStore } from '@/store';
import type { TaskListItem } from '@/api/habit';
import { habitApi, isTaskDueToday } from '@/api/habit';

export default function HabitCheckinPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const {
    tasks,
    fetchTasks,
    checkIn,
    isSubmitting,
  } = useHabitStore();

  const [refreshing, setRefreshing] = useState(false);
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set());
  const [summary, setSummary] = useState<{
    totalDue: number;
    completedCount: number;
    completionRate: number;
  } | null>(null);

  // 打卡确认弹窗
  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    task: TaskListItem | null;
  }>({ visible: false, task: null });

  useEffect(() => {
    if (currentChild) {
      fetchTasks(currentChild.id);
      loadSummary();
    }
  }, [currentChild]);

  const loadSummary = async () => {
    if (!currentChild) return;
    try {
      const res = await habitApi.getTodaySummary(currentChild.id);
      if (res.data?.code === 0 && res.data.data) {
        const d = res.data.data;
        setSummary({
          totalDue: d.totalDue,
          completedCount: d.completedCount,
          completionRate: d.completionRate,
        });
        // 同步已完成状态
        if (d.completedTaskIds?.length) {
          setCompletedIds(new Set(d.completedTaskIds));
        }
      }
    } catch (_) {
      // ignore
    }
  };

  const handleRefresh = async () => {
    if (!currentChild) return;
    setRefreshing(true);
    await Promise.all([fetchTasks(currentChild.id), loadSummary()]);
    setRefreshing(false);
  };

  // 点击打卡按钮 → 弹确认框
  const handleCheckInPress = (task: TaskListItem) => {
    if (completedIds.has(task.id)) return;
    setConfirmModal({ visible: true, task });
  };

  // 确认打卡
  const handleConfirmCheckIn = async () => {
    if (!confirmModal.task) return;
    const task = confirmModal.task;
    setConfirmModal({ visible: false, task: null });

    const success = await checkIn(task.id);
    if (success) {
      setCompletedIds(prev => new Set([...prev, task.id]));
      setSummary(prev => prev ? {
        ...prev,
        completedCount: prev.completedCount + 1,
        completionRate: prev.totalDue > 0
          ? (prev.completedCount + 1) / prev.totalDue
          : 0,
      } : null);
    }
  };

  // 今日应打卡的任务
  const todayTasks = tasks.filter(t => isTaskDueToday(t));
  const rate = summary?.completionRate ?? 0;
  const ratePercent = Math.round(rate * 100);

  const getTaskIcon = (name: string): string => {
    const n = name.toLowerCase();
    if (n.includes('睡') || n.includes('早起') || n.includes('起床')) return '🌙';
    if (n.includes('洗手') || n.includes('刷牙') || n.includes('洗脸')) return '🧼';
    if (n.includes('阅读') || n.includes('学习') || n.includes('作业')) return '📚';
    if (n.includes('运动') || n.includes('跳绳') || n.includes('跑步')) return '🏃';
    if (n.includes('护眼') || n.includes('远眺') || n.includes('休息')) return '👀';
    if (n.includes('整理') || n.includes('收拾')) return '🏠';
    if (n.includes('喝水')) return '💧';
    if (n.includes('吃饭') || n.includes('餐')) return '🍽️';
    return '⭐';
  };

  const renderTask = (task: TaskListItem) => {
    const done = completedIds.has(task.id);
    return (
      <TouchableOpacity
        key={task.id}
        style={[styles.taskCard, done && styles.taskCardDone]}
        onPress={() => handleCheckInPress(task)}
        disabled={done || isSubmitting}
        activeOpacity={0.7}
      >
        <View style={[styles.taskIconWrap, done && styles.taskIconDone]}>
          <Text style={styles.taskIcon}>{getTaskIcon(task.taskName)}</Text>
          {done && <View style={styles.doneBadge}><Text style={styles.doneBadgeText}>✓</Text></View>}
        </View>
        <View style={styles.taskInfo}>
          <Text style={[styles.taskName, done && styles.taskNameDone]}>{task.taskName}</Text>
          <Text style={styles.taskMeta}>
            {task.remindTime ? task.remindTime.slice(0, 5) : '全天可打卡'}
            {' · '}
            <Text style={styles.taskPoints}>+{task.rewardPoints}积分</Text>
          </Text>
        </View>
        <View style={[styles.checkBtn, done && styles.checkBtnDone]}>
          <Text style={[styles.checkBtnText, done && styles.checkBtnTextDone]}>
            {done ? '已完成' : '打卡'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* 顶部进度卡片 */}
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <Text style={styles.progressTitle}>今日打卡进度</Text>
            <Text style={styles.progressDate}>
              {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNum}>
                {summary?.completedCount ?? 0}
                <Text style={styles.statTotal}> / {summary?.totalDue ?? 0}</Text>
              </Text>
              <Text style={styles.statLabel}>完成数</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{ratePercent}%</Text>
              <Text style={styles.statLabel}>完成率</Text>
            </View>
          </View>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                { width: `${Math.min(ratePercent, 100)}%` },
              ]}
            />
          </View>
        </View>

        {/* 打卡列表 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>待打卡任务</Text>
            <TouchableOpacity onPress={() => router.push('/HabitTask')}>
              <Text style={styles.manageLink}>管理 →</Text>
            </TouchableOpacity>
          </View>

          {todayTasks.length === 0 ? (
            <EmptyState
              icon="📋"
              title="今日暂无待打卡任务"
              description="去习惯任务中添加新的习惯吧"
              actionText="添加任务"
              onAction={() => router.push('/HabitTask')}
            />
          ) : (
            todayTasks.map(renderTask)
          )}
        </View>

        {/* 已完成任务（全部任务） */}
        {completedIds.size > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>已完成 ({completedIds.size})</Text>
          </View>
        )}
      </ScrollView>

      {/* 打卡确认弹窗 */}
      {confirmModal.task && (
        <CheckInConfirmModal
          visible={confirmModal.visible}
          taskName={confirmModal.task.taskName}
          rewardPoints={confirmModal.task.rewardPoints}
          onConfirm={handleConfirmCheckIn}
          onCancel={() => setConfirmModal({ visible: false, task: null })}
        />
      )}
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
  // 进度卡片
  progressCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  progressDate: {
    fontSize: 12,
    color: '#999',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 28,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 2,
  },
  statTotal: {
    fontSize: 16,
    color: '#999',
    fontWeight: '400',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#E0E0E0',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  // 列表区
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  manageLink: {
    fontSize: 13,
    color: '#007AFF',
  },
  // 任务卡片
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  taskCardDone: {
    opacity: 0.6,
  },
  taskIconWrap: {
    position: 'relative',
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  taskIconDone: {
    backgroundColor: '#E8F5E9',
  },
  taskIcon: {
    fontSize: 22,
  },
  doneBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '700',
  },
  taskInfo: {
    flex: 1,
  },
  taskName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  taskNameDone: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  taskMeta: {
    fontSize: 12,
    color: '#999',
  },
  taskPoints: {
    color: '#FF9500',
  },
  checkBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#007AFF',
    borderRadius: 16,
  },
  checkBtnDone: {
    backgroundColor: '#E8F5E9',
  },
  checkBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  checkBtnTextDone: {
    color: '#4CAF50',
  },
});
