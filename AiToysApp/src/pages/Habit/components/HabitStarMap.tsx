/**
 * HabitStarMap
 *
 * 习惯星图 — 今日习惯的星球可视化
 *
 * 设计理念：
 * - 每个习惯是一颗"成长星球"，完成时星球发光
 * - 用彩色圆点代表不同习惯类型/图标
 * - 整体布局模拟星空感，温暖治愈
 *
 * 用法：
 *   <HabitStarMap tasks={todayTasks} onPress={goHabits} />
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { palette, spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';

interface TaskItem {
  id: number;
  taskName: string;
  icon?: string;
  checkInStatus: 'completed' | 'pending' | 'missed';
  completedAt?: string;
}

interface Props {
  tasks: TaskItem[];
  onPress?: () => void;
}

const STAR_COLORS = [
  '#FF8A65', // 橙
  '#4FC3F7', // 蓝
  '#AED581', // 绿
  '#FFD54F', // 黄
  '#F06292', // 粉
  '#BA68C8', // 紫
  '#4DB6AC', // 青
  '#FFB74D', // 琥珀
];

function HabitStar({ task, color }: { task: TaskItem; color: string }) {
  const isDone = task.checkInStatus === 'completed';
  return (
    <View style={[starStyles.starWrap, isDone && starStyles.starWrapDone]}>
      <View
        style={[
          starStyles.star,
          { backgroundColor: isDone ? color : '#F3F4F6' },
          isDone && starStyles.starDone,
        ]}
      >
        <Text style={starStyles.starIcon}>{isDone ? '✨' : (task.icon ?? '🌙')}</Text>
      </View>
      <Text
        style={[starStyles.starLabel, isDone ? starStyles.starLabelDone : starStyles.starLabelPending]}
        numberOfLines={1}
      >
        {task.taskName}
      </Text>
    </View>
  );
}

export function HabitStarMap({ tasks, onPress }: Props) {
  if (tasks.length === 0) return null;

  const completed = tasks.filter((t) => t.checkInStatus === 'completed').length;
  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <TouchableOpacity
      style={starStyles.container}
      activeOpacity={onPress ? 0.8 : 1}
      onPress={onPress}
    >
      {/* 标题行 */}
      <View style={starStyles.header}>
        <Text style={starStyles.title}>🌟 今日星球</Text>
        <View style={starStyles.badge}>
          <Text style={starStyles.badgeText}>{completed}/{total}</Text>
        </View>
      </View>

      {/* 星球网格 */}
      <View style={starStyles.grid}>
        {tasks.map((task, i) => (
          <HabitStar
            key={task.id}
            task={task}
            color={STAR_COLORS[i % STAR_COLORS.length]}
          />
        ))}
      </View>

      {/* 底部进度条 */}
      <View style={starStyles.progressTrack}>
        <View
          style={[
            starStyles.progressFill,
            { width: `${percent}%` },
            percent === 100 && starStyles.progressFillFull,
          ]}
        />
      </View>
      <Text style={starStyles.hint}>
        {percent === 100
          ? '🎉 今日星球全部点亮！'
          : `还有 ${total - completed} 颗星球等待点亮 ›`}
      </Text>
    </TouchableOpacity>
  );
}

const starStyles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    ...shadow.light,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  badge: {
    backgroundColor: palette.brand,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  starWrap: {
    alignItems: 'center',
    width: 72,
  },
  starWrapDone: {
    // 完成时有微微发光效果（阴影）
  },
  star: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  starDone: {
    ...shadow.light,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  starIcon: {
    fontSize: 20,
  },
  starLabel: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    lineHeight: 16,
  },
  starLabelDone: {
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
  },
  starLabelPending: {
    color: palette.text.tertiary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: palette.brand,
    borderRadius: 2,
  },
  progressFillFull: {
    backgroundColor: '#FFD700',
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    textAlign: 'center',
  },
});
