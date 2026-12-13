import { useCallback, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { toast, useChildStore, useHabitStore } from '@/store';
import {
  INITIAL_FORM,
  isFormDirty,
  validateHHmm,
  type WizardForm,
} from '../form';
import { HABIT_TEMPLATES, pickMedal } from '../templates';

export type WizardStep = 1 | 2 | 3 | 4;

/** 向导表单状态、校验、步骤流转与提交 */
export function useHabitWizard() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { createTask, isSubmitting } = useHabitStore();

  const [form, setForm] = useState<WizardForm>(INITIAL_FORM);
  const [step, setStep] = useState<WizardStep>(1);
  const [submitting, setSubmitting] = useState(false);

  const finalHabitName = useMemo(() => {
    const tpl = HABIT_TEMPLATES.find((t) => t.id === form.selectedTemplateId);
    if (tpl) return `${tpl.icon} ${tpl.name}`;
    if (form.customName.trim()) return `${form.customIcon} ${form.customName.trim()}`;
    return '';
  }, [form.selectedTemplateId, form.customName, form.customIcon]);

  const step1Done = finalHabitName.length > 0;
  const step2Done =
    form.frequency !== null &&
    (form.frequency === 'daily' ||
      form.frequency === 'custom' ||
      (form.frequency === 'weekly' && form.weekdays.length > 0));
  const step3Done =
    !form.remindEnabled ||
    (validateHHmm(form.remindTimeText) &&
      (form.remindChannelApp || form.remindChannelVoice));
  const step4Done = /^\d{1,4}$/.test(form.goalDaysText);

  const canSubmit =
    step1Done && step2Done && step3Done && step4Done && !submitting && !isSubmitting;

  const goNext = useCallback(() => {
    if (step === 1 && !step1Done) {
      toast.warning('请选择或输入一个习惯');
      return;
    }
    if (step === 2 && !step2Done) {
      toast.warning('请选择频率');
      return;
    }
    if (step === 3 && !step3Done) {
      toast.warning('提醒时间格式不正确（HH:mm）');
      return;
    }
    setStep((s) => (s < 4 ? ((s + 1) as WizardStep) : s));
  }, [step, step1Done, step2Done, step3Done]);

  const goPrev = useCallback(() => {
    setStep((s) => (s > 1 ? ((s - 1) as WizardStep) : s));
  }, []);

  const handleClose = useCallback(() => {
    if (!isFormDirty(form)) {
      router.back();
      return;
    }
    Alert.alert('确定放弃创建吗？', '已填写的内容将不会保存', [
      { text: '继续编辑', style: 'cancel' },
      { text: '放弃', style: 'destructive', onPress: () => router.back() },
    ]);
  }, [form, router]);

  const handleSubmit = useCallback(async () => {
    if (!currentChild) {
      toast.error('请先选择一个孩子');
      return;
    }
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      const repeatType: 1 | 2 | 3 =
        form.frequency === 'daily' ? 1 : form.frequency === 'weekly' ? 2 : 3;
      const descParts: string[] = [];
      if (form.goalDaysText) descParts.push(`目标 ${form.goalDaysText} 天`);
      descParts.push(`勋章：${pickMedal(parseInt(form.goalDaysText, 10) || 0)}`);

      const result = await createTask({
        childId: currentChild.id,
        taskName: finalHabitName,
        taskDesc: descParts.join('；'),
        remindTime:
          form.frequency === 'daily' || form.frequency === 'weekly'
            ? form.remindTimeText + ':00'
            : undefined,
        repeatType,
        repeatDays: form.frequency === 'weekly' ? form.weekdays : undefined,
        rewardPoints: 10,
      });

      if (result) {
        toast.success('习惯创建成功！');
        router.back();
      } else {
        toast.error('创建失败，请稍后再试');
      }
    } catch {
      toast.error('创建失败，请稍后再试');
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, currentChild, form, finalHabitName, createTask, router]);

  return {
    form,
    setForm,
    step,
    goNext,
    goPrev,
    handleClose,
    handleSubmit,
    canSubmit,
    submitting: submitting || isSubmitting,
    step1Done,
    step2Done,
    step3Done,
    step4Done,
  };
}
