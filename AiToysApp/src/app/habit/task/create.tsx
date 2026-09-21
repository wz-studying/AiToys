/**
 * 习惯任务创建页（自定义任务）
 *
 * 路由: /habit/task/create
 *
 * 字段：
 *  - 任务名（必填，1-30 字）
 *  - 任务描述（选填，0-100 字）
 *  - 完成奖励积分（必填，1-100 整数，自定义任务的积分会进入积分页总额）
 *
 * 流程：
 *  1. 调 useHabitStore.createTask 落库
 *  2. 成功后 toast 提示 + router.back() 回到习惯页
 *  3. 失败 toast 提示失败原因
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import {
  palette,
  spacing,
  radius,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';
import { useHabitStore, useChildStore, toast } from '@/store';
import { HABIT } from '@/constants/messages';

const NAME_MAX = 30;
const DESC_MAX = 100;
const POINTS_MAX = 100;
const POINTS_MIN = 1;
const POINTS_DEFAULT = 10;

const POINT_PRESETS = [5, 10, 20, 30];

export default function HabitTaskCreate() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { createTask, isSubmitting } = useHabitStore();

  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [rewardPoints, setRewardPoints] = useState<string>(
    String(POINTS_DEFAULT),
  );

  const trimmedName = useMemo(() => taskName.trim(), [taskName]);
  const trimmedDesc = useMemo(() => taskDesc.trim(), [taskDesc]);
  const pointsNumber = useMemo(() => {
    const n = Number.parseInt(rewardPoints, 10);
    return Number.isNaN(n) ? NaN : n;
  }, [rewardPoints]);

  const nameValid = trimmedName.length > 0 && trimmedName.length <= NAME_MAX;
  const pointsValid =
    Number.isInteger(pointsNumber) &&
    pointsNumber >= POINTS_MIN &&
    pointsNumber <= POINTS_MAX;
  const canSubmit = nameValid && pointsValid && !isSubmitting;

  const handleSubmit = useCallback(async () => {
    if (!currentChild) {
      toast.error('请先选择一个孩子');
      return;
    }
    if (!nameValid) {
      toast.error(HABIT.CreateTaskNameRequired);
      return;
    }
    if (!pointsValid) {
      toast.error(HABIT.CreateTaskRewardInvalid);
      return;
    }
    const result = await createTask({
      childId: currentChild.id,
      taskName: trimmedName,
      taskDesc: trimmedDesc || undefined,
      rewardPoints: pointsNumber,
      repeatType: 'daily' as any,
    });
    if (result) {
      toast.success(HABIT.CreateTaskSuccess);
      router.back();
    } else {
      toast.error(HABIT.CreateTaskFailed);
    }
  }, [
    currentChild,
    nameValid,
    pointsValid,
    trimmedName,
    trimmedDesc,
    pointsNumber,
    createTask,
    router,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 顶部导航 */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={10}
            style={styles.backBtn}
          >
            <Text style={styles.back}>←</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{HABIT.CreateTaskTitle}</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 任务名称 */}
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{HABIT.CreateTaskNameLabel}</Text>
              <Text style={styles.counter}>
                {trimmedName.length}/{NAME_MAX}
              </Text>
            </View>
            <TextInput
              style={styles.input}
              value={taskName}
              onChangeText={setTaskName}
              placeholder={HABIT.CreateTaskNamePlaceholder}
              placeholderTextColor={palette.text.tertiary}
              maxLength={NAME_MAX}
              returnKeyType="next"
            />
          </View>

          {/* 任务描述 */}
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{HABIT.CreateTaskDescLabel}</Text>
              <Text style={styles.counter}>
                {trimmedDesc.length}/{DESC_MAX}
              </Text>
            </View>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={taskDesc}
              onChangeText={setTaskDesc}
              placeholder={HABIT.CreateTaskDescPlaceholder}
              placeholderTextColor={palette.text.tertiary}
              maxLength={DESC_MAX}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* 奖励积分 */}
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{HABIT.CreateTaskRewardLabel}</Text>
              <Text style={styles.hint}>{HABIT.CreateTaskRewardHint}</Text>
            </View>

            <View style={styles.pointsRow}>
              <View style={styles.pointsInputWrap}>
                <TextInput
                  style={styles.pointsInput}
                  value={rewardPoints}
                  onChangeText={(t) => setRewardPoints(t.replace(/[^0-9]/g, ''))}
                  placeholder={HABIT.CreateTaskRewardPlaceholder}
                  placeholderTextColor={palette.text.tertiary}
                  keyboardType="number-pad"
                  maxLength={3}
                />
                <Text style={styles.pointsUnit}>
                  {HABIT.CreateTaskPointsUnit}
                </Text>
              </View>
            </View>

            {/* 快捷选择 */}
            <View style={styles.presetRow}>
              {POINT_PRESETS.map((p) => {
                const active = pointsNumber === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setRewardPoints(String(p))}
                    style={[
                      styles.presetChip,
                      active && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        active && styles.presetTextActive,
                      ]}
                    >
                      +{p}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 提示：积分会进入积分页 */}
            <View style={styles.tipBox}>
              <Text style={styles.tipEmoji}>💡</Text>
              <Text style={styles.tipText}>
                完成该任务后获得的积分会自动记入孩子的「积分账户」，并出现在积分页明细里
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* 底部按钮 */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit}
            activeOpacity={0.85}
          >
            <Text style={styles.submitText}>
              {isSubmitting ? '提交中...' : HABIT.CreateTaskAdd}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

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
  backBtn: { width: 32, alignItems: 'flex-start' },
  back: { fontSize: 24, color: palette.text.primary, paddingHorizontal: 4 },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  field: {
    marginBottom: spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  counter: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  input: {
    height: 44,
    borderRadius: radius.card,
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.base,
    color: palette.text.primary,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  inputMultiline: {
    height: 88,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  pointsInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: radius.card,
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: palette.brand,
    minWidth: 140,
  },
  pointsInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    paddingVertical: 0,
  },
  pointsUnit: {
    fontSize: fontSize.base,
    color: palette.text.secondary,
    marginLeft: 6,
  },
  presetRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: palette.bg.card,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  presetChipActive: {
    backgroundColor: palette.brand,
    borderColor: palette.brand,
  },
  presetText: {
    fontSize: 13,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  presetTextActive: {
    color: '#fff',
    fontWeight: fontWeight.semibold,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderRadius: radius.card,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  tipEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: '#8B5A00',
    lineHeight: 18,
  },
  footer: {
    padding: spacing.md,
    backgroundColor: palette.bg.card,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  submitBtn: {
    height: 48,
    borderRadius: radius.card,
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: '#fff',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
});
