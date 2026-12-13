import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';

import { useChildStore, useHabitStore, toast } from '@/store';
import { useMonthCalendar } from '@/features/habit/hooks/useMonthCalendar';
import { computeMonthStats, computeStreak, mapStatus } from './model';

export function useHabitDetail(habitId: number) {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { getHabitById, tasks, pauseTask, resumeTask, deleteTask, isSubmitting } = useHabitStore();

  const habit = useMemo(() => {
    if (!Number.isFinite(habitId)) return undefined;
    return getHabitById(habitId) ?? tasks.find((t) => t.id === habitId);
  }, [habitId, getHabitById, tasks]);

  const calendar = useMonthCalendar(currentChild?.id ?? null);

  const days = calendar.data?.days ?? [];
  const monthStats = useMemo(() => computeMonthStats(days), [days]);
  const currentStreak = useMemo(() => computeStreak(days), [days]);
  const status = mapStatus(habit?.status);

  const close = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/habit');
  }, [router]);

  const edit = useCallback(() => {
    router.push(`/habit/edit/${habitId}`);
  }, [router, habitId]);

  const createHabit = useCallback(() => {
    router.push('/habit/task/wizard');
  }, [router]);

  const togglePause = useCallback(async () => {
    if (!habit) return;
    if (habit.status === 1) {
      const ok = await pauseTask(habit.id);
      if (ok) toast.info('已暂停');
      else toast.error('暂停失败');
    } else {
      const ok = await resumeTask(habit.id);
      if (ok) toast.success('已恢复');
      else toast.error('恢复失败');
    }
  }, [habit, pauseTask, resumeTask]);

  const remove = useCallback(() => {
    if (!habit) return;
    Alert.alert('删除习惯', `确定要删除「${habit.taskName}」吗？删除后无法恢复。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          const ok = await deleteTask(habit.id);
          if (ok) {
            toast.success('已删除');
            close();
          } else {
            toast.error('删除失败');
          }
        },
      },
    ]);
  }, [habit, deleteTask, close]);

  return {
    habit,
    status,
    days,
    year: calendar.year,
    month: calendar.month,
    monthStats,
    currentStreak,
    loading: calendar.loading,
    isSubmitting,
    goPrevMonth: calendar.goPrevMonth,
    goNextMonth: calendar.goNextMonth,
    close,
    edit,
    togglePause,
    remove,
    createHabit,
  };
}
