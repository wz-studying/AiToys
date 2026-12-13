import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
import { taskStar } from '@/styles/decorTokens';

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

function HabitStar({ task, color }: { task: TaskItem; color: string }) {
  const styles = useStyles();
  const isDone = task.checkInStatus === 'completed';
  return (
    <View style={styles.starWrap}>
      <View
        style={[
          styles.star,
          { backgroundColor: isDone ? color : undefined },
          !isDone && styles.starPending,
          isDone && styles.starDone,
        ]}
      >
        <Text style={styles.starIcon}>{isDone ? '✨' : (task.icon ?? '🌙')}</Text>
      </View>
      <Text
        style={[styles.starLabel, isDone ? styles.starLabelDone : styles.starLabelPending]}
        numberOfLines={1}
      >
        {task.taskName}
      </Text>
    </View>
  );
}

export function HabitStarMap({ tasks, onPress }: Props) {
  const styles = useStyles();
  const c = useSemanticColors();
  if (tasks.length === 0) return null;

  const completed = tasks.filter((t) => t.checkInStatus === 'completed').length;
  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={onPress ? 0.8 : 1}
      onPress={onPress}
    >
      <View style={styles.header}>
        <Text style={styles.title}>🌟 今日星球</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{completed}/{total}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {tasks.map((task, i) => (
          <HabitStar
            key={task.id}
            task={task}
            color={taskStar[i % taskStar.length]}
          />
        ))}
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${percent}%` },
            percent === 100 && { backgroundColor: c.warning },
          ]}
        />
      </View>
      <Text style={styles.hint}>
        {percent === 100
          ? '🎉 今日星球全部点亮！'
          : `还有 ${total - completed} 颗星球等待点亮 ›`}
      </Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: c.card,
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
    color: c.textPrimary,
  },
  badge: {
    backgroundColor: c.brand,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: c.textInverse,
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
  star: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  starPending: {
    backgroundColor: c.cardAlt,
  },
  starDone: {
    ...shadow.light,
    borderWidth: 2,
    borderColor: c.card,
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
    color: c.textPrimary,
    fontWeight: fontWeight.semibold,
  },
  starLabelPending: {
    color: c.textTertiary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: c.cardAlt,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: c.brand,
    borderRadius: 2,
  },
  hint: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
  },
});

const useStyles = createThemedStyles(makeStyles);
