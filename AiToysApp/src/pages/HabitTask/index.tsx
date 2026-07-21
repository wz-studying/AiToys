/**
 * 习惯任务页面
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/common';
import { useHabitStore, useChildStore } from '@/store';
import { getRepeatTypeLabel } from '@/api/habit';
import type { TaskListItem } from '@/api/habit';

export default function HabitTaskPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const {
    tasks,
    isLoading,
    isSubmitting,
    fetchTasks,
    checkIn,
  } = useHabitStore();

  const [refreshing, setRefreshing] = useState(false);
  const [completedTaskIds, setCompletedTaskIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (currentChild) {
      fetchTasks(currentChild.id);
    }
  }, [currentChild]);

  const handleRefresh = async () => {
    if (!currentChild) return;
    setRefreshing(true);
    await fetchTasks(currentChild.id);
    setRefreshing(false);
  };

  const handleCheckIn = async (task: TaskListItem) => {
    const success = await checkIn(task.id);
    if (success) {
      setCompletedTaskIds(prev => new Set([...prev, task.id]));
    }
  };

  const getTaskTypeIcon = (taskName: string): string => {
    const name = taskName.toLowerCase();
    if (name.includes('睡') || name.includes('早起')) return '🌙';
    if (name.includes('洗手') || name.includes('刷牙')) return '🧼';
    if (name.includes('阅读') || name.includes('学习')) return '📚';
    if (name.includes('运动') || name.includes('跳绳')) return '🏃';
    if (name.includes('护眼') || name.includes('远眺')) return '👀';
    return '⭐';
  };

  const renderTask = (task: TaskListItem) => {
    const isCompleted = completedTaskIds.has(task.id);

    return (
      <TouchableOpacity
        key={task.id}
        style={styles.taskCard}
        onPress={() => router.push(`/HabitTask/${task.id}`)}
      >
        <View style={styles.taskLeft}>
          <View style={styles.taskIcon}>
            <Text style={styles.taskIconText}>{getTaskTypeIcon(task.taskName)}</Text>
          </View>
          <View style={styles.taskInfo}>
            <Text style={styles.taskName}>{task.taskName}</Text>
            <Text style={styles.taskDesc}>
              {getRepeatTypeLabel(task.repeatType)}
              {task.remindTime ? ` · ${task.remindTime.slice(0, 5)}` : ''}
            </Text>
            <Text style={styles.taskReward}>+{task.rewardPoints}积分</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.checkInButton,
            isCompleted && styles.checkInButtonCompleted,
          ]}
          onPress={() => handleCheckIn(task)}
          disabled={isCompleted || isSubmitting}
        >
          <Text style={[
            styles.checkInText,
            isCompleted && styles.checkInTextCompleted,
          ]}>
            {isCompleted ? '✓' : '打卡'}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const completedCount = tasks.filter(t => completedTaskIds.has(t.id)).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* 今日打卡进度 */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>今日打卡</Text>
            <Text style={styles.progressDate}>
              {new Date().toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
            </Text>
          </View>
          <View style={styles.progressContent}>
            <Text style={styles.progressNumber}>
              {completedCount}
              <Text style={styles.progressTotal}>/{tasks.length}</Text>
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${tasks.length ? (completedCount / tasks.length) * 100 : 0}%` },
              ]}
            />
          </View>
        </View>

        {/* 任务列表 */}
        <View style={styles.taskSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>习惯任务</Text>
            <TouchableOpacity onPress={() => router.push('/HabitTask/create')}>
              <Text style={styles.addButton}>+ 添加</Text>
            </TouchableOpacity>
          </View>

          {tasks.length === 0 ? (
            <EmptyState
              icon="📋"
              title="暂无任务"
              description="点击添加习惯任务，开始打卡"
              actionText="添加任务"
              onAction={() => router.push('/HabitTask/create')}
            />
          ) : (
            tasks.map(renderTask)
          )}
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
  },
  progressCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  progressDate: {
    fontSize: 13,
    color: '#999',
  },
  progressContent: {
    alignItems: 'center',
    marginBottom: 10,
  },
  progressNumber: {
    fontSize: 40,
    fontWeight: '700',
    color: '#007AFF',
  },
  progressTotal: {
    fontSize: 20,
    color: '#999',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  taskSection: {
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  addButton: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  taskIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  taskIconText: {
    fontSize: 20,
  },
  taskInfo: {
    flex: 1,
  },
  taskName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  taskDesc: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  taskReward: {
    fontSize: 11,
    color: '#FF9800',
  },
  checkInButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 16,
  },
  checkInButtonCompleted: {
    backgroundColor: '#E8F5E9',
  },
  checkInText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  checkInTextCompleted: {
    color: '#4CAF50',
  },
});
