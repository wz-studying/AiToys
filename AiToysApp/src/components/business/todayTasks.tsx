
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useChildStore, useHabitStore, usePointsStore, alert } from '@/store';
import { HabitCard } from './habitCard';
import { useFloatingPoints } from '@/components/floatingScoreProvider';
import { notifyHabitCompleted } from '@/services/notification/notifiers';
import { isTaskDueToday } from '@/api/habitTypes';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
interface TodayTasksProps {
  compact?: boolean; // 紧凑模式（首页卡片用）
}

export const TodayTasks: React.FC<TodayTasksProps> = ({ compact = false }) => {
  const styles = useStyles();

  const router = useRouter();
  const { currentChild } = useChildStore();
  const {
    tasks,
    todayTasks,
    todayCheckInMap,
    fetchTasks,
    checkIn,
    isSubmitting,
  } = useHabitStore();
  const { addPoints, addLocalTransaction } = usePointsStore();
  const { showPoints } = useFloatingPoints();

  useFocusEffect(
    useCallback(() => {
      if (currentChild) {
        fetchTasks(currentChild.id);
      }
    }, [currentChild?.id]),
  );

  const handleCheckIn = async (taskId: number) => {
    const ok = await checkIn(taskId);
    if (ok) {
      // 打卡成功后增加积分
      if (currentChild) {
        const task = tasks.find(t => t.id === taskId);
        const points = task?.rewardPoints || 10;
        // 触发飘字动画
        showPoints(points);
        // 推送通知（任务规范：习惯完成通知）
        void notifyHabitCompleted({
          habitId: String(taskId),
          habitName: task?.taskName || '习惯任务',
          childName: currentChild.name,
          points,
        });
        await addPoints(currentChild.id, points, `完成任务：${task?.taskName || '习惯任务'}`);
        // 同步追加一条本地流水（积分页明细立即可见）
        addLocalTransaction({
          childId: currentChild.id,
          amount: points,
          type: 'TASK_REWARD',
          remark: `完成任务：${task?.taskName || '习惯任务'}`,
        });
      }
      alert.show('打卡成功', '积分已到账，继续保持！');
    }
  };

  const completedCount = Object.values(todayCheckInMap).filter(
    (s) => s === 'completed',
  ).length;

  const todayTotal = tasks.filter((t) => isTaskDueToday(t)).length;
  const progress = todayTotal > 0 ? completedCount / todayTotal : 0;

  if (compact) {
    return (
      <View style={styles.compactCard}>
        <View style={styles.compactHeader}>
          <Text style={styles.compactTitle}>今日任务</Text>
          <TouchableOpacity onPress={() => router.push('/habit')}>
            <Text style={styles.compactMore}>查看全部</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {completedCount}/{todayTotal}
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progress * 100)}%` },
              ]}
            />
          </View>
        </View>

        {todayTasks.length === 0 ? (
          <Text style={styles.emptyHint}>今日暂无任务</Text>
        ) : (
          <FlatList
            horizontal
            data={todayTasks.slice(0, 3)}
            keyExtractor={(item) => String(item.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.compactList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.compactItem}
                onPress={() => router.push('/habit/task/wizard')}
              >
                <HabitCard
                  task={item}
                  checkInStatus={item.checkInStatus}
                  onCheckIn={
                    item.checkInStatus !== 'completed' && !isSubmitting
                      ? () => handleCheckIn(item.id)
                      : undefined
                  }
                />
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    );
  }

  // 完整模式
  return (
    <View style={styles.fullCard}>
      <View style={styles.fullHeader}>
        <Text style={styles.fullTitle}>今日任务</Text>
        <Text style={styles.fullDate}>
          {new Date().toLocaleDateString('zh-CN', {
            month: 'long',
            day: 'numeric',
          })}
        </Text>
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.progressText}>
          {completedCount}/{todayTotal}
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(progress * 100)}%` },
            ]}
          />
        </View>
      </View>

      {todayTasks.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyEmoji}>🎉</Text>
          <Text style={styles.emptyTitle}>今日任务全部完成！</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/habit/task/create')}
          >
            <Text style={styles.addBtnText}>添加新任务</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={todayTasks}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <HabitCard
              task={item}
              checkInStatus={item.checkInStatus}
              onCheckIn={
                item.checkInStatus !== 'completed' && !isSubmitting
                  ? () => handleCheckIn(item.id)
                  : undefined
              }
              onPress={() => router.push('/habit/task/wizard')}
            />
          )}
        />
      )}
    </View>
  );
};

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  // ===== 紧凑模式 =====
  compactCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
  },
  compactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  compactTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
  },
  compactMore: {
    fontSize: 13,
    color: c.info,
  },
  compactList: {
    paddingTop: 8,
    gap: 10,
  },
  compactItem: {
    width: 260,
    marginRight: 10,
  },

  // ===== 完整模式 =====
  fullCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
  },
  fullHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fullTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  fullDate: {
    fontSize: 13,
    color: c.textTertiary,
  },

  // ===== 通用 =====
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  progressText: {
    fontSize: 22,
    fontWeight: '800',
    color: c.info,
    minWidth: 52,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: c.cardAlt,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: c.info,
    borderRadius: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: c.textTertiary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 15,
    color: c.textSecondary,
    marginBottom: 14,
  },
  addBtn: {
    backgroundColor: c.info,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  addBtnText: {
    color: c.textInverse,
    fontSize: 14,
    fontWeight: '600',
  },
});

const useStyles = createThemedStyles(makeStyles);
