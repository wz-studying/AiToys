/**
 * 习惯任务编辑页面
 * 路由：/HabitTask/[id]
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useChildStore, useHabitStore, alert } from '@/store';
import type { RepeatType, TaskListItem, UpdateTaskRequest } from '@/api/habit';

const REPEAT_TYPES: { value: RepeatType; label: string }[] = [
  { value: 1, label: '每天' },
  { value: 2, label: '每周' },
  { value: 3, label: '每月' },
];

const DAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

const TIME_PRESETS = ['06:00', '07:00', '08:00', '12:00', '18:00', '20:00', '21:00'];

export default function EditHabitTaskPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const taskId = params.id ? parseInt(params.id, 10) : null;

  const { currentChild } = useChildStore();
  const { fetchTask, updateTask, deleteTask, pauseTask, resumeTask, isSubmitting, isLoading } =
    useHabitStore();

  const [task, setTask] = useState<TaskListItem | null>(null);
  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [repeatType, setRepeatType] = useState<RepeatType>(1);
  const [repeatDays, setRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [remindTime, setRemindTime] = useState('');
  const [rewardPoints, setRewardPoints] = useState('10');

  useEffect(() => {
    if (!taskId) return;
    (async () => {
      const t = await fetchTask(taskId);
      if (t) {
        setTask(t);
        setTaskName(t.taskName);
        setTaskDesc(t.taskDesc ?? '');
        setRepeatType(t.repeatType);
        setRepeatDays(t.repeatDays.length > 0 ? t.repeatDays : [1, 2, 3, 4, 5]);
        setRemindTime(t.remindTime ? t.remindTime.slice(0, 5) : '');
        setRewardPoints(String(t.rewardPoints));
      }
    })();
  }, [taskId]);

  const toggleDay = (day: number) => {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  };

  const handleSubmit = async () => {
    if (!taskName.trim()) {
      alert.show('提示', '请输入任务名称');
      return;
    }
    if (!task) return;
    if (repeatType === 2 && repeatDays.length === 0) {
      alert.show('提示', '请选择重复的星期');
      return;
    }

    const data: UpdateTaskRequest = {
      id: task.id,
      taskName: taskName.trim(),
      taskDesc: taskDesc.trim() || undefined,
      repeatType,
      repeatDays:
        repeatType === 1
          ? [0, 1, 2, 3, 4, 5, 6]
          : repeatType === 2
          ? repeatDays
          : [1],
      rewardPoints: parseInt(rewardPoints, 10) || 10,
    };

    if (remindTime) {
      data.remindTime = remindTime + ':00';
    }

    const ok = await updateTask(data);
    if (ok) {
      alert.show('保存成功', `「${taskName}」已更新`, [
        { text: '确定', onPress: () => router.back() },
      ]);
    }
  };

  const handleDelete = () => {
    if (!task) return;
    alert.show('删除任务', `确定删除「${task.taskName}」吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          const ok = await deleteTask(task.id);
          if (ok) router.back();
        },
      },
    ]);
  };

  const handleTogglePause = async () => {
    if (!task) return;
    if (task.status === 1) {
      await pauseTask(task.id);
      setTask((prev) => prev ? { ...prev, status: 2 } : prev);
    } else {
      await resumeTask(task.id);
      setTask((prev) => prev ? { ...prev, status: 1 } : prev);
    }
  };

  if (isLoading && !task) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#007AFF" />
        <Text style={styles.loadingText}>加载中…</Text>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>任务不存在</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.retryLink}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isPaused = task.status === 2;

  return (
    <SafeKeyboardView>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑任务</Text>
        <TouchableOpacity
          style={[styles.statusBtn, isPaused && styles.statusBtnResume]}
          onPress={handleTogglePause}
        >
          <Text style={[styles.statusBtnText, isPaused && styles.statusBtnTextResume]}>
            {isPaused ? '启用' : '暂停'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* 任务名称 */}
        <Text style={styles.label}>任务名称 *</Text>
        <TextInput
          style={[styles.input, isPaused && styles.inputPaused]}
          placeholder="如：每天读书30分钟"
          placeholderTextColor="#BBB"
          value={taskName}
          onChangeText={setTaskName}
          maxLength={50}
          editable={!isPaused}
        />

        {/* 任务描述 */}
        <Text style={styles.label}>任务描述</Text>
        <TextInput
          style={[styles.input, styles.textArea, isPaused && styles.inputPaused]}
          placeholder="补充说明（可选）"
          placeholderTextColor="#BBB"
          value={taskDesc}
          onChangeText={setTaskDesc}
          multiline
          numberOfLines={3}
          maxLength={200}
          editable={!isPaused}
        />

        {/* 重复规则 */}
        <Text style={styles.label}>重复规则</Text>
        <View style={styles.repeatTypes}>
          {REPEAT_TYPES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[
                styles.repeatChip,
                repeatType === r.value && styles.repeatChipActive,
                isPaused && styles.chipDisabled,
              ]}
              onPress={() => !isPaused && setRepeatType(r.value)}
              disabled={isPaused}
            >
              <Text
                style={[
                  styles.repeatChipText,
                  repeatType === r.value && styles.repeatChipTextActive,
                ]}
              >
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {repeatType === 2 && !isPaused && (
          <View style={styles.dayRow}>
            {DAY_LABELS.map((label, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.dayChip,
                  repeatDays.includes(i) && styles.dayChipActive,
                ]}
                onPress={() => toggleDay(i)}
              >
                <Text
                  style={[
                    styles.dayChipText,
                    repeatDays.includes(i) && styles.dayChipTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {repeatType === 2 && isPaused && (
          <Text style={styles.hint}>
            已暂停 · 当前：{repeatDays.map((d) => DAY_LABELS[d]).join('、')}
          </Text>
        )}
        {repeatType === 1 && <Text style={styles.hint}>每天都会提醒</Text>}
        {repeatType === 3 && <Text style={styles.hint}>每月 1 号提醒</Text>}

        {/* 提醒时间 */}
        <Text style={styles.label}>提醒时间</Text>
        {!isPaused && (
          <View style={styles.timeRow}>
            {TIME_PRESETS.map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.timeChip,
                  remindTime === t && styles.timeChipActive,
                ]}
                onPress={() => setRemindTime(remindTime === t ? '' : t)}
              >
                <Text
                  style={[
                    styles.timeChipText,
                    remindTime === t && styles.timeChipTextActive,
                  ]}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TextInput
          style={[styles.input, { marginTop: 8 }]}
          placeholder="自定义时间 HH:mm"
          placeholderTextColor="#BBB"
          value={remindTime}
          onChangeText={(v) =>
            setRemindTime(v.replace(/[^0-9:]/g, '').slice(0, 5))
          }
          maxLength={5}
          keyboardType="numbers-and-punctuation"
          editable={!isPaused}
        />

        {/* 奖励积分 */}
        <Text style={styles.label}>奖励积分</Text>
        <View style={styles.pointsRow}>
          {['5', '10', '15', '20', '30'].map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.pointsChip,
                rewardPoints === p && styles.pointsChipActive,
                isPaused && styles.chipDisabled,
              ]}
              onPress={() => !isPaused && setRewardPoints(p)}
              disabled={isPaused}
            >
              <Text
                style={[
                  styles.pointsChipText,
                  rewardPoints === p && styles.pointsChipTextActive,
                ]}
              >
                +{p}
              </Text>
            </TouchableOpacity>
          ))}
          <TextInput
            style={[styles.input, styles.pointsInput]}
            placeholder="自定义"
            placeholderTextColor="#BBB"
            value={rewardPoints}
            onChangeText={(v) => setRewardPoints(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={4}
            editable={!isPaused}
          />
        </View>

        {/* 保存按钮 */}
        {!isPaused && (
          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitBtnText}>
              {isSubmitting ? '保存中…' : '保存修改'}
            </Text>
          </TouchableOpacity>
        )}

        {isPaused && (
          <Text style={styles.pausedHint}>
            任务已暂停，启用后可编辑
          </Text>
        )}

        {/* 删除按钮 */}
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>删除任务</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeKeyboardView>
  );
}

function SafeKeyboardView({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFF3E0',
  },
  statusBtnResume: {
    backgroundColor: '#E8F5E9',
  },
  statusBtnText: {
    fontSize: 13,
    color: '#FF9500',
    fontWeight: '600',
  },
  statusBtnTextResume: {
    color: '#4CAF50',
  },
  scroll: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F7FA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
  },
  retryLink: {
    color: '#007AFF',
    fontSize: 14,
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  inputPaused: {
    backgroundColor: '#F5F5F5',
    color: '#999',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  repeatTypes: {
    flexDirection: 'row',
    gap: 8,
  },
  repeatChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  repeatChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  repeatChipText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  repeatChipTextActive: {
    color: '#007AFF',
  },
  chipDisabled: {
    opacity: 0.5,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  dayChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  dayChipText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  dayChipTextActive: {
    color: '#007AFF',
  },
  hint: {
    fontSize: 12,
    color: '#999',
    marginTop: 6,
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#fff',
  },
  timeChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  timeChipText: {
    fontSize: 13,
    color: '#666',
  },
  timeChipTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  pointsChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFD580',
    backgroundColor: '#FFFBF0',
  },
  pointsChipActive: {
    borderColor: '#FF9500',
    backgroundColor: '#FFF3E0',
  },
  pointsChipText: {
    fontSize: 14,
    color: '#FF9500',
    fontWeight: '600',
  },
  pointsChipTextActive: {
    color: '#E65100',
  },
  pointsInput: {
    width: 90,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 28,
  },
  submitBtnDisabled: {
    backgroundColor: '#A0CFFF',
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  pausedHint: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
  },
  deleteBtn: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  deleteBtnText: {
    fontSize: 14,
    color: '#FF3B30',
  },
});
