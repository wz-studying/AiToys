/**
 * 习惯编辑页
 *
 * 路由：/habit/edit/[id]
 *
 * 数据来源：
 *  - useHabitStore.getHabitById(id)  // 现有习惯数据
 *
 * 结构（与新建向导一致，但单页表单 + 预填现有值）：
 *  1. 习惯名称（含 Emoji）
 *  2. 习惯图标（Emoji 选择器）
 *  3. 频率（每天/每周/自定义）
 *  4. 时间（HH:mm 输入）
 *  5. 提醒设置（开关 + 时间）
 *  6. 目标天数
 *
 * 保存：
 *  - 调用 useHabitStore.updateTask
 *  - emoji/icon 拼入 taskName（API 无单独字段）
 *  - goalDays / medal / remindChannel 写进 taskDesc（API 无单独字段）
 *
 * 交互：
 *  - 保存成功：Toast + router.back() 回详情页
 *  - 保存失败：Toast 错误
 *  - 返回/关闭：若 dirty → Alert.alert 确认
 *  - 删除：Alert.alert 二次确认 → deleteTask → 跳列表
 *
 * 字段映射：
 *  - id            ↔ habit_task.id
 *  - taskName      ↔ habit_task.task_name（含 emoji）
 *  - taskDesc      ↔ habit_task.task_desc（含 goalDays/medal/remindChannel）
 *  - remindTime    ↔ habit_task.remind_time (HH:mm:ss)
 *  - repeatType    ↔ habit_task.repeat_type (1=每天 / 2=每周 / 3=每月)
 *  - repeatDays    ↔ habit_task.repeat_days[]
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useHabitStore, toast } from '@/store';
import {
  palette,
  spacing,
  radius,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';
import type { TaskListItem } from '@/api/habitTypes';

// ---------- 常量 ----------
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const EMOJI_LIST = ['🛏️', '🪥', '📚', '🏃', '🧸', '📖', '🌙', '☀️', '🍎', '🎨', '🎵', '✨'];
const NAME_MAX = 30;
const DESC_MAX = 200;

type Frequency = 'daily' | 'weekly' | 'custom';

// ---------- Helpers ----------
function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

/** 从 "🛏️ 起床" 这种 taskName 拆出 (emoji, name) */
function parseHabitName(raw: string): { icon: string; name: string } {
  const m = raw.match(/^(\p{Emoji})\s*(.+)$/u);
  if (m) return { icon: m[1], name: m[2] };
  return { icon: '✨', name: raw };
}

function mapRepeatType(t: TaskListItem['repeatType']): Frequency {
  if (t === 1) return 'daily';
  if (t === 2) return 'weekly';
  return 'custom';
}

/** 从 taskDesc 解析 "目标 21 天；勋章：🥉 铜勋章；提醒：App + 语音" */
function parseTaskDesc(desc?: string | null): {
  goalDays: number;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
} {
  const result = { goalDays: 21, remindChannelApp: true, remindChannelVoice: true };
  if (!desc) return result;
  const goal = desc.match(/目标\s*(\d+)\s*天/);
  if (goal) result.goalDays = parseInt(goal[1], 10) || 21;
  if (/App/.test(desc)) result.remindChannelApp = true;
  if (/语音|小智/.test(desc)) result.remindChannelVoice = true;
  if (/仅语音/.test(desc)) result.remindChannelApp = false;
  if (/仅App|仅推送/.test(desc)) result.remindChannelVoice = false;
  return result;
}

function buildTaskDesc(opts: {
  goalDays: number;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
}): string {
  const parts: string[] = [];
  parts.push(`目标 ${opts.goalDays} 天`);
  const channels: string[] = [];
  if (opts.remindChannelApp) channels.push('App');
  if (opts.remindChannelVoice) channels.push('语音');
  parts.push(`提醒：${channels.join('+') || '关'}`);
  return parts.join('；');
}

function validateHHmm(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

function formatRemindForApi(t: string): string {
  // HH:mm → HH:mm:ss（与后端一致）
  return validateHHmm(t) ? `${t}:00` : '';
}

function formatRemindForUi(t?: string | null): string {
  if (!t) return '19:00';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

// ---------- Form State ----------
interface FormState {
  name: string;
  icon: string;
  frequency: Frequency;
  weekdays: number[];
  remindTimeText: string;
  remindEnabled: boolean;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
  goalDaysText: string;
}

function buildInitialForm(habit: TaskListItem): FormState {
  const { icon, name } = parseHabitName(habit.taskName);
  const parsed = parseTaskDesc(habit.taskDesc);
  return {
    name,
    icon,
    frequency: mapRepeatType(habit.repeatType),
    weekdays: habit.repeatDays ?? [],
    remindTimeText: formatRemindForUi(habit.remindTime),
    remindEnabled: !!habit.remindTime,
    remindChannelApp: parsed.remindChannelApp,
    remindChannelVoice: parsed.remindChannelVoice,
    goalDaysText: String(parsed.goalDays),
  };
}

function isDirty(initial: FormState, current: FormState): boolean {
  return (
    initial.name !== current.name ||
    initial.icon !== current.icon ||
    initial.frequency !== current.frequency ||
    JSON.stringify(initial.weekdays) !== JSON.stringify(current.weekdays) ||
    initial.remindTimeText !== current.remindTimeText ||
    initial.remindEnabled !== current.remindEnabled ||
    initial.remindChannelApp !== current.remindChannelApp ||
    initial.remindChannelVoice !== current.remindChannelVoice ||
    initial.goalDaysText !== current.goalDaysText
  );
}

// ============== 主页面 ==============
export default function HabitEdit() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const habitId = Number(params.id ?? '');
  const { tasks, getHabitById, updateTask, deleteTask, isSubmitting } = useHabitStore();
  const habit = useMemo(
    () => (Number.isFinite(habitId) ? getHabitById(habitId) : undefined) ?? tasks.find(t => t.id === habitId),
    [habitId, getHabitById, tasks],
  );

  const [initialForm, setInitialForm] = useState<FormState | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 初始化表单：prefill 现有数据
  useEffect(() => {
    if (!habit) {
      // store 里没有 → 异步 fetch
      const fn = async () => {
        const { fetchTask } = useHabitStore.getState();
        await fetchTask(habitId);
        const fetched = useHabitStore.getState().getHabitById(habitId);
        if (fetched) {
          const init = buildInitialForm(fetched);
          setInitialForm(init);
          setForm(init);
        }
        setLoading(false);
      };
      fn();
    } else {
      const init = buildInitialForm(habit);
      setInitialForm(init);
      setForm(init);
      setLoading(false);
    }
  }, [habit, habitId]);

  const dirty = useMemo(
    () => (form && initialForm ? isDirty(initialForm, form) : false),
    [form, initialForm],
  );

  // ---- 校验 ----
  const nameValid = !!form && form.name.trim().length > 0 && form.name.trim().length <= NAME_MAX;
  const step2Done =
    !!form &&
    form.frequency !== null &&
    (form.frequency === 'daily' ||
      form.frequency === 'custom' ||
      (form.frequency === 'weekly' && form.weekdays.length > 0));
  const step3Done =
    !!form &&
    (!form.remindEnabled || (validateHHmm(form.remindTimeText) && (form.remindChannelApp || form.remindChannelVoice)));
  const step4Done = !!form && /^\d{1,4}$/.test(form.goalDaysText);
  const canSubmit = !!form && nameValid && step2Done && step3Done && step4Done && !saving && !isSubmitting;

  // ---- 关闭 ----
  const handleClose = useCallback(() => {
    if (dirty) {
      Alert.alert('确定放弃修改吗？', '已修改的内容将不会保存', [
        { text: '继续编辑', style: 'cancel' },
        { text: '放弃', style: 'destructive', onPress: () => router.back() },
      ]);
      return;
    }
    router.back();
  }, [dirty, router]);

  // ---- 保存 ----
  const handleSave = useCallback(async () => {
    if (!form || !habit) return;
    if (!canSubmit) return;

    setSaving(true);
    try {
      const repeatType: 1 | 2 | 3 =
        form.frequency === 'daily' ? 1 : form.frequency === 'weekly' ? 2 : 3;

      const newTaskName = `${form.icon} ${form.name.trim()}`.trim();
      const newTaskDesc = buildTaskDesc({
        goalDays: parseInt(form.goalDaysText, 10) || 21,
        remindChannelApp: form.remindChannelApp,
        remindChannelVoice: form.remindChannelVoice,
      });

      const ok = await updateTask({
        id: habit.id,
        taskName: newTaskName,
        taskDesc: newTaskDesc,
        remindTime:
          form.frequency === 'daily' || form.frequency === 'weekly'
            ? formatRemindForApi(form.remindTimeText)
            : undefined,
        repeatType,
        repeatDays: form.frequency === 'weekly' ? form.weekdays : undefined,
      });

      if (ok) {
        toast.success('保存成功');
        router.back();
      } else {
        toast.error('保存失败，请稍后再试');
      }
    } catch {
      toast.error('保存失败，请稍后再试');
    } finally {
      setSaving(false);
    }
  }, [form, habit, canSubmit, updateTask, router]);

  // ---- 删除 ----
  const handleDelete = useCallback(() => {
    if (!habit) return;
    Alert.alert(
      '删除习惯',
      `确定要删除「${habit.taskName}」吗？删除后无法恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteTask(habit.id);
            if (ok) {
              toast.success('已删除');
              // 跳回习惯主页（列表）
              router.replace('/habit' as any);
            } else {
              toast.error('删除失败');
            }
          },
        },
      ],
    );
  }, [habit, deleteTask, router]);

  // ---- 渲染 ----
  if (loading || !form || !initialForm) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>加载中…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!habit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={styles.headerIcon}>
            <Text style={styles.headerBack}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑习惯</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>🤔</Text>
          <Text style={styles.emptyText}>未找到该习惯</Text>
        </View>
      </SafeAreaView>
    );
  }

  const FREQUENCIES: { id: Frequency; label: string; sub: string }[] = [
    { id: 'daily', label: '每天', sub: '固定时间提醒' },
    { id: 'weekly', label: '每周', sub: '选择星期 + 时间' },
    { id: 'custom', label: '自定义', sub: '高级设置' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 顶部导航 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} hitSlop={10} style={styles.headerIcon}>
            <Text style={styles.headerBack}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑习惯</Text>
          <TouchableOpacity
            onPress={handleSave}
            hitSlop={10}
            style={styles.headerIcon}
            disabled={!canSubmit}
          >
            <Text style={[styles.headerSave, !canSubmit && styles.headerSaveDisabled]}>
              保存
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 习惯名称 */}
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>习惯名称</Text>
              <Text style={styles.counter}>
                {form.name.trim().length}/{NAME_MAX}
              </Text>
            </View>
            <TextInput
              style={[styles.input, !nameValid && styles.inputError]}
              value={form.name}
              onChangeText={t =>
                setForm(prev => (prev ? { ...prev, name: t } : prev))
              }
              placeholder="给习惯起个名字"
              placeholderTextColor={palette.text.tertiary}
              maxLength={NAME_MAX}
              returnKeyType="next"
            />
          </View>

          {/* Emoji 选择器 */}
          <View style={styles.field}>
            <Text style={styles.label}>习惯图标</Text>
            <View style={styles.emojiRow}>
              {EMOJI_LIST.map(e => {
                const active = form.icon === e;
                return (
                  <TouchableOpacity
                    key={e}
                    style={[styles.emojiCell, active && styles.emojiCellActive]}
                    onPress={() => setForm(prev => (prev ? { ...prev, icon: e } : prev))}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewIcon}>{form.icon}</Text>
              <Text style={styles.previewName}>
                {form.name.trim() || '（未命名）'}
              </Text>
            </View>
          </View>

          {/* 频率 */}
          <View style={styles.field}>
            <Text style={styles.label}>频率</Text>
            <View style={styles.freqRow}>
              {FREQUENCIES.map(f => {
                const active = form.frequency === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    style={[styles.freqCell, active && styles.freqCellActive]}
                    onPress={() =>
                      setForm(prev => (prev ? { ...prev, frequency: f.id } : prev))
                    }
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[styles.freqLabel, active && styles.freqLabelActive]}
                    >
                      {f.label}
                    </Text>
                    <Text style={[styles.freqSub, active && styles.freqSubActive]}>
                      {f.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {form.frequency === 'weekly' && (
              <View style={{ marginTop: spacing.sm }}>
                <Text style={styles.fieldSubLabel}>选择星期</Text>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((w, idx) => {
                    const active = form.weekdays.includes(idx);
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.weekCell, active && styles.weekCellActive]}
                        onPress={() =>
                          setForm(prev =>
                            prev
                              ? {
                                  ...prev,
                                  weekdays: active
                                    ? prev.weekdays.filter(d => d !== idx)
                                    : [...prev.weekdays, idx],
                                }
                              : prev,
                          )
                        }
                      >
                        <Text style={[styles.weekText, active && styles.weekTextActive]}>
                          {w}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {(form.frequency === 'daily' || form.frequency === 'weekly') && (
              <View style={{ marginTop: spacing.sm }}>
                <Text style={styles.fieldSubLabel}>时间（HH:mm）</Text>
                <TextInput
                  style={styles.input}
                  value={form.remindTimeText}
                  onChangeText={t =>
                    setForm(prev => (prev ? { ...prev, remindTimeText: t } : prev))
                  }
                  placeholder="19:00"
                  placeholderTextColor={palette.text.tertiary}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
            )}

            {form.frequency === 'custom' && (
              <View style={styles.tipBox}>
                <Text style={styles.tipEmoji}>⚙️</Text>
                <Text style={styles.tipText}>
                  高级设置入口：按月重复 / 自定义间隔 — 后续版本开放
                </Text>
              </View>
            )}
          </View>

          {/* 提醒开关 */}
          <View style={styles.field}>
            <View style={styles.switchRow}>
              <Text style={styles.label}>开启提醒</Text>
              <Switch
                value={form.remindEnabled}
                onValueChange={v =>
                  setForm(prev => (prev ? { ...prev, remindEnabled: v } : prev))
                }
                trackColor={{ false: '#E0E0E0', true: palette.brand }}
              />
            </View>

            {form.remindEnabled && (
              <>
                <View style={{ marginTop: spacing.sm }}>
                  <Text style={styles.fieldSubLabel}>提醒时间</Text>
                  <TextInput
                    style={styles.input}
                    value={form.remindTimeText}
                    onChangeText={t =>
                      setForm(prev => (prev ? { ...prev, remindTimeText: t } : prev))
                    }
                    placeholder="19:00"
                    placeholderTextColor={palette.text.tertiary}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                  <Text style={styles.hint}>
                    提醒：{form.remindTimeText}（计划时间前 10 分钟）
                  </Text>
                </View>

                <View style={styles.channelRow}>
                  <View style={styles.switchRow}>
                    <Text style={styles.channelLabel}>📱 App 推送</Text>
                    <Switch
                      value={form.remindChannelApp}
                      onValueChange={v =>
                        setForm(prev => (prev ? { ...prev, remindChannelApp: v } : prev))
                      }
                      trackColor={{ false: '#E0E0E0', true: palette.brand }}
                    />
                  </View>
                  <View style={styles.switchRow}>
                    <Text style={styles.channelLabel}>🤖 小智语音</Text>
                    <Switch
                      value={form.remindChannelVoice}
                      onValueChange={v =>
                        setForm(prev => (prev ? { ...prev, remindChannelVoice: v } : prev))
                      }
                      trackColor={{ false: '#E0E0E0', true: palette.brand }}
                    />
                  </View>
                </View>
              </>
            )}
          </View>

          {/* 目标天数 */}
          <View style={styles.field}>
            <Text style={styles.label}>目标天数</Text>
            <TextInput
              style={styles.input}
              value={form.goalDaysText}
              onChangeText={t =>
                setForm(prev =>
                  prev ? { ...prev, goalDaysText: t.replace(/[^0-9]/g, '') } : prev,
                )
              }
              placeholder="21"
              placeholderTextColor={palette.text.tertiary}
              keyboardType="number-pad"
              maxLength={4}
            />
            <Text style={styles.hint}>推荐：21 天养成习惯</Text>
          </View>

          {/* 删除习惯（底部，红色） */}
          <View style={{ marginTop: spacing.xl }}>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              activeOpacity={0.85}
            >
              <Text style={styles.deleteBtnText}>🗑 删除此习惯</Text>
            </TouchableOpacity>
            <Text style={styles.deleteHint}>
              删除后该习惯的所有打卡记录将一同移除，无法恢复
            </Text>
          </View>

          <View style={{ height: 60 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============== Styles ==============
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
  headerIcon: { width: 60, alignItems: 'flex-start' },
  headerBack: { fontSize: 24, color: palette.text.primary },
  headerSave: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.brand,
    paddingHorizontal: 4,
  },
  headerSaveDisabled: { color: palette.text.tertiary },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
  },

  body: { padding: spacing.md, paddingBottom: spacing.lg },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: { color: palette.text.secondary, fontSize: fontSize.sm },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
  emptyText: { fontSize: fontSize.base, color: palette.text.secondary },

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
  fieldSubLabel: {
    fontSize: 12,
    color: palette.text.secondary,
    marginBottom: 4,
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
  inputError: { borderColor: '#FF4D4F' },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 4,
  },

  emojiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -2,
  },
  emojiCell: {
    width: 44,
    height: 44,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
    margin: 2,
    borderWidth: 1.5,
    borderColor: palette.border.light,
  },
  emojiCellActive: { borderColor: palette.brand, backgroundColor: palette.bg.page },
  emojiText: { fontSize: 22 },

  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
  },
  previewIcon: {
    fontSize: 32,
    marginRight: spacing.sm,
  },
  previewName: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },

  freqRow: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  freqCell: {
    flex: 1,
    marginHorizontal: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: palette.bg.card,
    borderWidth: 1.5,
    borderColor: palette.border.light,
    alignItems: 'center',
  },
  freqCellActive: { borderColor: palette.brand, backgroundColor: palette.brand + '10' },
  freqLabel: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  freqLabelActive: { color: palette.brand },
  freqSub: {
    fontSize: 11,
    color: palette.text.secondary,
    textAlign: 'center',
  },
  freqSubActive: { color: palette.brand },

  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekCell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.bg.card,
    borderWidth: 1.5,
    borderColor: palette.border.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekCellActive: { backgroundColor: palette.brand, borderColor: palette.brand },
  weekText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  weekTextActive: { color: '#fff' },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  channelRow: {
    marginTop: spacing.sm,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
  },
  channelLabel: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    flex: 1,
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

  deleteBtn: {
    height: 48,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: '#FF4D4F',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
  },
  deleteBtnText: {
    color: '#FF4D4F',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  deleteHint: {
    fontSize: 11,
    color: palette.text.secondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});