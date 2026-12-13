import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';

import { useHabitStore, toast } from '@/store';
import {
  buildInitialForm,
  isDirty,
  isFormSubmittable,
  toUpdatePayload,
  type HabitFormState,
} from './model';

/** 习惯编辑页状态：预填、脏检查、保存、删除 */
export function useHabitEdit(habitId: number) {
  const router = useRouter();
  const { tasks, getHabitById, updateTask, deleteTask, isSubmitting } = useHabitStore();

  const habit = useMemo(
    () =>
      (Number.isFinite(habitId) ? getHabitById(habitId) : undefined) ??
      tasks.find((t) => t.id === habitId),
    [habitId, getHabitById, tasks],
  );

  const [initialForm, setInitialForm] = useState<HabitFormState | null>(null);
  const [form, setForm] = useState<HabitFormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // store 里没有记录时按 id 拉一次，避免深链进入空白
  useEffect(() => {
    if (habit) {
      const init = buildInitialForm(habit);
      setInitialForm(init);
      setForm(init);
      setLoading(false);
      return;
    }
    let alive = true;
    const run = async () => {
      const { fetchTask } = useHabitStore.getState();
      await fetchTask(habitId);
      const fetched = useHabitStore.getState().getHabitById(habitId);
      if (!alive) return;
      if (fetched) {
        const init = buildInitialForm(fetched);
        setInitialForm(init);
        setForm(init);
      }
      setLoading(false);
    };
    void run();
    return () => {
      alive = false;
    };
  }, [habit, habitId]);

  const dirty = !!form && !!initialForm && isDirty(initialForm, form);
  const canSubmit = isFormSubmittable(form) && !saving && !isSubmitting;

  const patch = useCallback((patchValue: Partial<HabitFormState>) => {
    setForm((prev) => (prev ? { ...prev, ...patchValue } : prev));
  }, []);

  const close = useCallback(() => {
    if (!dirty) {
      router.back();
      return;
    }
    Alert.alert('确定放弃修改吗？', '已修改的内容将不会保存', [
      { text: '继续编辑', style: 'cancel' },
      { text: '放弃', style: 'destructive', onPress: () => router.back() },
    ]);
  }, [dirty, router]);

  const save = useCallback(async () => {
    if (!form || !habit || !canSubmit) return;
    setSaving(true);
    try {
      const ok = await updateTask(toUpdatePayload(habit.id, form));
      if (!ok) {
        toast.error('保存失败，请稍后再试');
        return;
      }
      toast.success('保存成功');
      router.back();
    } catch {
      toast.error('保存失败，请稍后再试');
    } finally {
      setSaving(false);
    }
  }, [form, habit, canSubmit, updateTask, router]);

  const remove = useCallback(() => {
    if (!habit) return;
    Alert.alert('删除习惯', `确定要删除「${habit.taskName}」吗？删除后无法恢复。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          const ok = await deleteTask(habit.id);
          if (!ok) {
            toast.error('删除失败');
            return;
          }
          toast.success('已删除');
          router.replace('/habit');
        },
      },
    ]);
  }, [habit, deleteTask, router]);

  return { form, habit, loading, dirty, canSubmit, patch, close, save, remove };
}
