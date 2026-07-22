/**
 * 习惯任务创建页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useHabitStore, alert } from '@/store';
import type { RepeatType, CreateTaskRequest } from '@/api/habit';
import { getRepeatTypeLabel } from '@/api/habit';

const REPEAT_TYPES: { value: RepeatType; label: string }[] = [
  { value: 1, label: '每天' },
  { value: 2, label: '每周' },
  { value: 3, label: '每月' },
];

const DAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

const TIME_PRESETS = ['06:00', '07:00', '08:00', '12:00', '18:00', '20:00', '21:00'];

export default function CreateHabitTaskPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { createTask, isSubmitting, tasks } = useHabitStore();

  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [repeatType, setRepeatType] = useState<RepeatType>(1);
  const [repeatDays, setRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]); // 周一至周五
  const [remindTime, setRemindTime] = useState('');
  const [rewardPoints, setRewardPoints] = useState('10');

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
    if (!currentChild) {
      alert.show('错误', '未选择儿童账号');
      return;
    }
    if (repeatType === 2 && repeatDays.length === 0) {
      alert.show('提示', '请选择重复的星期');
      return;
    }

    // 重复任务检测
    const trimmedName = taskName.trim();
    const duplicate = tasks.find(
      (t) => t.childId === currentChild.id && t.taskName === trimmedName && t.status !== 3,
    );
    if (duplicate) {
      alert.show('重复任务', `已存在同名任务「${trimmedName}」，无需重复创建`);
      return;
    }

    const data: CreateTaskRequest = {
      childId: currentChild.id,
      taskName: trimmedName,
      taskDesc: taskDesc.trim() || undefined,
      repeatType,
      repeatDays: repeatType === 1 ? [0, 1, 2, 3, 4, 5, 6] : repeatType === 2 ? repeatDays : [1],
      rewardPoints: parseInt(rewardPoints, 10) || 10,
    };

    if (remindTime) {
      data.remindTime = remindTime + ':00';
    }

    const result = await createTask(data);
    if (result) {
      alert.show('创建成功', `「${trimmedName}」已创建`, [
        { text: '确定', onPress: () => router.back() },
      ]);
    } else {
      const errMsg = useHabitStore.getState().error;
      alert.show('创建失败', errMsg || '请稍后重试');
    }
  };

  return (
    <SafeKeyboardView>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>创建任务</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* 任务名称 */}
        <Text style={styles.label}>任务名称 *</Text>
        <TextInput
          style={styles.input}
          placeholder="如：每天读书30分钟"
          placeholderTextColor="#BBB"
          value={taskName}
          onChangeText={setTaskName}
          maxLength={50}
        />

        {/* 任务描述 */}
        <Text style={styles.label}>任务描述</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="补充说明（可选）"
          placeholderTextColor="#BBB"
          value={taskDesc}
          onChangeText={setTaskDesc}
          multiline
          numberOfLines={3}
          maxLength={200}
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
              ]}
              onPress={() => setRepeatType(r.value)}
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

        {/* 星期选择（仅每周） */}
        {repeatType === 2 && (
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
        {repeatType === 1 && (
          <Text style={styles.hint}>每天都会提醒</Text>
        )}
        {repeatType === 3 && (
          <Text style={styles.hint}>每月 1 号提醒</Text>
        )}

        {/* 提醒时间 */}
        <Text style={styles.label}>提醒时间</Text>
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
        <TextInput
          style={[styles.input, { marginTop: 8 }]}
          placeholder="自定义时间 HH:mm"
          placeholderTextColor="#BBB"
          value={remindTime}
          onChangeText={(v) => setRemindTime(v.replace(/[^0-9:]/g, '').slice(0, 5))}
          maxLength={5}
          keyboardType="numbers-and-punctuation"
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
              ]}
              onPress={() => setRewardPoints(p)}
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
          />
        </View>

        {/* 提交 */}
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          <Text style={styles.submitBtnText}>
            {isSubmitting ? '创建中…' : '创建任务'}
          </Text>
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
  scroll: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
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
});
