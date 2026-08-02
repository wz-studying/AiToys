/**
 * 新建习惯 - 四步表单向导
 *
 * 任务规范实现的"创建习惯"全屏页面（区别于 HabitTaskCreate 单页表单）：
 *  - 步骤 1：选择习惯类型（6 个预设模板 + 自定义）
 *  - 步骤 2：设置频率（每天 / 每周 / 自定义）
 *  - 步骤 3：提醒设置（开关 + 时间 + App 推送 + 小智语音）
 *  - 步骤 4：目标 + 勋章预览
 *
 * 数据提交：
 *  - 调用 useHabitStore.createTask（任务规范称之为 addHabit，
 *    当前 store 仅暴露 createTask，方法语义等价：创建任务）
 *  - 字段映射：
 *      addHabit.habitType → taskName（含 emoji）
 *      addHabit.repeatType → CreateTaskRequest.repeatType: 1/2/3
 *      addHabit.remindTime → remindTime (HH:mm)
 *      addHabit.goalDays → 后端无此字段，写入 taskDesc（"目标 N 天"）
 *      addHabit.medal → 后端无此字段，写入 taskDesc
 *  - 后端 status 字段是数字枚举 1-启用 2-暂停 3-作废；
 *    任务规范中的 status: 'active' 对应 status: 1
 *  - 后端无 progress 字段，progress: 0 仅作为前端展示态
 *
 * 交互：
 *  - 创建成功：toast.success + router.back()
 *  - 创建失败：toast.error
 *  - 关闭按钮 ✕：若有输入 → Alert.alert 确认弹窗
 *
 * 时间选择器说明：
 *  - 项目 package.json 未安装 @react-native-community/datetimepicker
 *  - 此处用纯 RN TextInput（HH:mm）+ 正则校验，避免引入新依赖
 */

import React, { useCallback, useMemo, useState } from 'react';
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
import { useRouter } from 'expo-router';
import { useChildStore, useHabitStore, toast } from '@/store';
import { palette, spacing, radius, fontSize, fontWeight } from '@/styles/designTokens';

// ---------- 预设模板 ----------
const HABIT_TEMPLATES = [
  { id: 'wake', name: '起床', icon: '🛏️' },
  { id: 'brush', name: '刷牙', icon: '🪥' },
  { id: 'read', name: '读书', icon: '📚' },
  { id: 'exercise', name: '运动', icon: '🏃' },
  { id: 'tidy', name: '整理玩具', icon: '🧸' },
  { id: 'story', name: '睡前故事', icon: '📖' },
] as const;

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

const EMOJI_LIST = ['🛏️', '🪥', '📚', '🏃', '🧸', '📖', '🌙', '☀️', '🍎', '🎨', '🎵', '✨'];

// 勋章：按目标天数分级（任务规范要求"自动生成"）
function pickMedal(days: number): string {
  if (days >= 90) return '🏆 金勋章';
  if (days >= 30) return '🥇 银勋章';
  if (days >= 21) return '🥉 铜勋章';
  if (days >= 7) return '🌟 小星星';
  return '🌱 新芽';
}

type Frequency = 'daily' | 'weekly' | 'custom';
type RemindChannel = 'app' | 'voice';

interface FormState {
  // step 1
  selectedTemplateId: string | null;
  customName: string;
  customIcon: string;
  // step 2
  frequency: Frequency | null;
  weekdays: number[]; // 0=周日
  remindTimeText: string; // HH:mm
  // step 3
  remindEnabled: boolean;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
  // step 4
  goalDaysText: string;
}

const INITIAL: FormState = {
  selectedTemplateId: null,
  customName: '',
  customIcon: '✨',
  frequency: null,
  weekdays: [],
  remindTimeText: '19:00',
  remindEnabled: true,
  remindChannelApp: true,
  remindChannelVoice: true,
  goalDaysText: '21',
};

function isFormDirty(form: FormState): boolean {
  return (
    form.selectedTemplateId !== null ||
    form.customName.length > 0 ||
    form.customIcon !== '✨' ||
    form.frequency !== null ||
    form.weekdays.length > 0 ||
    form.remindTimeText !== '19:00' ||
    form.goalDaysText !== '21'
  );
}

function validateHHmm(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export default function HabitWizardCreate() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { createTask, isSubmitting } = useHabitStore();

  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitting, setSubmitting] = useState(false);

  // 派生：习惯名 + 图标
  const finalHabitName = useMemo(() => {
    const tpl = HABIT_TEMPLATES.find(t => t.id === form.selectedTemplateId);
    if (tpl) return `${tpl.icon} ${tpl.name}`;
    if (form.customName.trim()) return `${form.customIcon} ${form.customName.trim()}`;
    return '';
  }, [form.selectedTemplateId, form.customName, form.customIcon]);

  // 派生：步骤完成度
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

  // ---- Step 切换 ----
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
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
    setStep(s => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  }, [step, step1Done, step2Done, step3Done]);

  const goPrev = useCallback(() => {
    setStep(s => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s));
  }, []);

  // ---- 关闭按钮 ----
  const handleClose = useCallback(() => {
    if (isFormDirty(form)) {
      Alert.alert('确定放弃创建吗？', '已填写的内容将不会保存', [
        { text: '继续编辑', style: 'cancel' },
        {
          text: '放弃',
          style: 'destructive',
          onPress: () => router.back(),
        },
      ]);
      return;
    }
    router.back();
  }, [form, router]);

  // ---- 提交 ----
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
      const medal = pickMedal(parseInt(form.goalDaysText, 10) || 0);
      descParts.push(`勋章：${medal}`);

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

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 顶部导航 */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleClose}
            hitSlop={10}
            style={styles.closeBtn}
          >
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>新建习惯</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* 步骤指示器 */}
        <View style={styles.stepIndicator}>
          {[1, 2, 3, 4].map(n => {
            const active = step === n;
            const passed = step > n;
            return (
              <React.Fragment key={n}>
                <View
                  style={[
                    styles.stepDot,
                    active && styles.stepDotActive,
                    passed && styles.stepDotPassed,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepDotText,
                      (active || passed) && styles.stepDotTextActive,
                    ]}
                  >
                    {n}
                  </Text>
                </View>
                {n < 4 && (
                  <View
                    style={[
                      styles.stepLine,
                      passed && styles.stepLinePassed,
                    ]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 && (
            <Step1
              form={form}
              setForm={setForm}
              step1Done={step1Done}
            />
          )}
          {step === 2 && (
            <Step2
              form={form}
              setForm={setForm}
              step2Done={step2Done}
            />
          )}
          {step === 3 && (
            <Step3
              form={form}
              setForm={setForm}
              step3Done={step3Done}
            />
          )}
          {step === 4 && (
            <Step4
              form={form}
              setForm={setForm}
              step4Done={step4Done}
            />
          )}
        </ScrollView>

        {/* 底部按钮 */}
        <View style={styles.footer}>
          {step > 1 && (
            <TouchableOpacity
              style={[styles.footerBtn, styles.footerBtnSecondary]}
              onPress={goPrev}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnSecondaryText}>上一步</Text>
            </TouchableOpacity>
          )}
          {step < 4 ? (
            <TouchableOpacity
              style={[styles.footerBtn, styles.footerBtnPrimary]}
              onPress={goNext}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnPrimaryText}>下一步</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.footerBtn,
                styles.footerBtnPrimary,
                !canSubmit && styles.footerBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!canSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnPrimaryText}>
                {submitting || isSubmitting ? '创建中...' : '创建习惯'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============== Step 1: 选择类型 ==============
function Step1({
  form,
  setForm,
  step1Done,
}: {
  form: FormState;
  setForm: (updater: (prev: FormState) => FormState) => void;
  step1Done: boolean;
}) {
  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 1 · 选择习惯类型</Text>
      <Text style={styles.sectionSubtitle}>
        从常用模板中选择，或自定义一个属于孩子的习惯
      </Text>

      <View style={styles.templateGrid}>
        {HABIT_TEMPLATES.map(t => {
          const active = form.selectedTemplateId === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.templateCell, active && styles.templateCellActive]}
              activeOpacity={0.7}
              onPress={() =>
                setForm(prev => ({
                  ...prev,
                  selectedTemplateId: t.id,
                  customName: '',
                }))
              }
            >
              <Text style={styles.templateIcon}>{t.icon}</Text>
              <Text
                style={[
                  styles.templateName,
                  active && styles.templateNameActive,
                ]}
              >
                {t.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.divider} />

      <Text style={styles.fieldLabel}>自定义习惯</Text>
      <View style={styles.customRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="给习惯起个名字"
          placeholderTextColor={palette.text.placeholder}
          value={form.customName}
          onChangeText={t =>
            setForm(prev => ({
              ...prev,
              customName: t,
              selectedTemplateId: null,
            }))
          }
          maxLength={20}
        />
      </View>
      <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>选个 Emoji</Text>
      <View style={styles.emojiRow}>
        {EMOJI_LIST.map(e => {
          const active = form.customIcon === e;
          return (
            <TouchableOpacity
              key={e}
              style={[styles.emojiCell, active && styles.emojiCellActive]}
              onPress={() =>
                setForm(prev => ({
                  ...prev,
                  customIcon: e,
                  selectedTemplateId: null,
                }))
              }
            >
              <Text style={styles.emojiText}>{e}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>
          {step1Done
            ? `✓ 已选择：${
                HABIT_TEMPLATES.find(t => t.id === form.selectedTemplateId)?.name ||
                form.customName
              }`
            : '⚠ 还没选择或输入习惯'}
        </Text>
      </View>
    </View>
  );
}

// ============== Step 2: 频率 ==============
function Step2({
  form,
  setForm,
  step2Done,
}: {
  form: FormState;
  setForm: (updater: (prev: FormState) => FormState) => void;
  step2Done: boolean;
}) {
  const FREQUENCIES: { id: Frequency; label: string; sub: string }[] = [
    { id: 'daily', label: '每天', sub: '固定时间提醒' },
    { id: 'weekly', label: '每周', sub: '选择星期 + 时间' },
    { id: 'custom', label: '自定义', sub: '高级设置' },
  ];

  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 2 · 设置频率</Text>
      <Text style={styles.sectionSubtitle}>选择习惯的执行节奏</Text>

      <View style={styles.freqRow}>
        {FREQUENCIES.map(f => {
          const active = form.frequency === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[styles.freqCell, active && styles.freqCellActive]}
              onPress={() =>
                setForm(prev => ({ ...prev, frequency: f.id }))
              }
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.freqLabel,
                  active && styles.freqLabelActive,
                ]}
              >
                {f.label}
              </Text>
              <Text
                style={[
                  styles.freqSub,
                  active && styles.freqSubActive,
                ]}
              >
                {f.sub}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {(form.frequency === 'daily' || form.frequency === 'weekly') && (
        <>
          {form.frequency === 'weekly' && (
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>选择星期</Text>
              <View style={styles.weekRow}>
                {WEEKDAYS.map((w, idx) => {
                  const active = form.weekdays.includes(idx);
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.weekCell,
                        active && styles.weekCellActive,
                      ]}
                      onPress={() =>
                        setForm(prev => ({
                          ...prev,
                          weekdays: active
                            ? prev.weekdays.filter(d => d !== idx)
                            : [...prev.weekdays, idx],
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.weekText,
                          active && styles.weekTextActive,
                        ]}
                      >
                        {w}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>提醒时间（HH:mm）</Text>
            <TextInput
              style={styles.input}
              value={form.remindTimeText}
              onChangeText={t =>
                setForm(prev => ({ ...prev, remindTimeText: t }))
              }
              placeholder="19:00"
              placeholderTextColor={palette.text.placeholder}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </View>
        </>
      )}

      {form.frequency === 'custom' && (
        <View style={styles.tipBox}>
          <Text style={styles.tipEmoji}>⚙️</Text>
          <Text style={styles.tipText}>
            高级设置入口：按月重复 / 自定义间隔 / 智能跳过 — 后续版本开放
          </Text>
        </View>
      )}

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>
          {step2Done ? '✓ 频率已设置' : '⚠ 请先设置频率'}
        </Text>
      </View>
    </View>
  );
}

// ============== Step 3: 提醒 ==============
function Step3({
  form,
  setForm,
  step3Done,
}: {
  form: FormState;
  setForm: (updater: (prev: FormState) => FormState) => void;
  step3Done: boolean;
}) {
  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 3 · 提醒设置</Text>
      <Text style={styles.sectionSubtitle}>设置提醒时间与方式（可选）</Text>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>开启提醒</Text>
        <Switch
          value={form.remindEnabled}
          onValueChange={v =>
            setForm(prev => ({ ...prev, remindEnabled: v }))
          }
          trackColor={{ false: '#E0E0E0', true: palette.brand }}
        />
      </View>

      {form.remindEnabled && (
        <>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>提醒时间</Text>
            <TextInput
              style={styles.input}
              value={form.remindTimeText}
              onChangeText={t =>
                setForm(prev => ({ ...prev, remindTimeText: t }))
              }
              placeholder="19:00"
              placeholderTextColor={palette.text.placeholder}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
            <Text style={styles.hint}>
              默认：{form.remindTimeText}（计划时间前 10 分钟）
            </Text>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>提醒方式</Text>
            <View style={styles.channelRow}>
              <View style={styles.switchRow}>
                <Text style={styles.channelLabel}>📱 App 推送</Text>
                <Switch
                  value={form.remindChannelApp}
                  onValueChange={v =>
                    setForm(prev => ({ ...prev, remindChannelApp: v }))
                  }
                  trackColor={{ false: '#E0E0E0', true: palette.brand }}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.channelLabel}>🤖 小智语音</Text>
                <Switch
                  value={form.remindChannelVoice}
                  onValueChange={v =>
                    setForm(prev => ({ ...prev, remindChannelVoice: v }))
                  }
                  trackColor={{ false: '#E0E0E0', true: palette.brand }}
                />
              </View>
            </View>
          </View>
        </>
      )}

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>
          {step3Done ? '✓ 提醒设置完成' : '⚠ 时间格式或提醒方式无效'}
        </Text>
      </View>
    </View>
  );
}

// ============== Step 4: 目标 + 勋章 ==============
function Step4({
  form,
  setForm,
  step4Done,
}: {
  form: FormState;
  setForm: (updater: (prev: FormState) => FormState) => void;
  step4Done: boolean;
}) {
  const days = parseInt(form.goalDaysText, 10) || 0;
  const medal = pickMedal(days);

  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 4 · 目标设置</Text>
      <Text style={styles.sectionSubtitle}>设定目标天数，系统会自动生成奖励勋章</Text>

      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>目标天数</Text>
        <TextInput
          style={styles.input}
          value={form.goalDaysText}
          onChangeText={t =>
            setForm(prev => ({
              ...prev,
              goalDaysText: t.replace(/[^0-9]/g, ''),
            }))
          }
          placeholder="21"
          placeholderTextColor={palette.text.placeholder}
          keyboardType="number-pad"
          maxLength={4}
        />
        <Text style={styles.hint}>推荐：21 天养成习惯</Text>
      </View>

      <View style={styles.medalBox}>
        <Text style={styles.medalEmoji}>{medal.split(' ')[0]}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.medalTitle}>{medal.split(' ')[1]}</Text>
          <Text style={styles.medalSub}>连续完成 {days} 天后解锁</Text>
        </View>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>
          {step4Done ? '✓ 目标已设置' : '⚠ 请输入目标天数'}
        </Text>
      </View>
    </View>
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
  closeBtn: { width: 32, alignItems: 'flex-start' },
  closeIcon: {
    fontSize: 20,
    color: palette.text.primary,
    paddingHorizontal: 4,
    fontWeight: '500',
  },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },

  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.card,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: palette.border.light,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
  },
  stepDotActive: { borderColor: palette.brand, backgroundColor: palette.brand },
  stepDotPassed: { borderColor: palette.brand, backgroundColor: palette.brand },
  stepDotText: {
    fontSize: 12,
    fontWeight: fontWeight.semibold,
    color: palette.text.placeholder,
  },
  stepDotTextActive: { color: '#fff' },
  stepLine: {
    width: 32,
    height: 2,
    backgroundColor: palette.border.light,
    marginHorizontal: 4,
  },
  stepLinePassed: { backgroundColor: palette.brand },

  body: { padding: spacing.md, paddingBottom: spacing.xl },

  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: spacing.md,
  },

  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  templateCell: {
    width: '33.333%',
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  templateCellActive: {},
  templateIcon: {
    fontSize: 36,
    textAlign: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.border.light,
  },
  templateName: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    color: palette.text.primary,
    marginTop: 4,
    fontWeight: fontWeight.medium,
  },
  templateNameActive: { color: palette.brand, fontWeight: fontWeight.semibold },

  divider: {
    height: 1,
    backgroundColor: palette.border.light,
    marginVertical: spacing.md,
  },

  fieldBlock: { marginBottom: spacing.md },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  input: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.base,
    color: palette.text.primary,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 4,
  },

  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emojiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -2,
    marginTop: spacing.xs,
  },
  emojiCell: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
    margin: 2,
    borderWidth: 1.5,
    borderColor: palette.border.light,
  },
  emojiCellActive: { borderColor: palette.brand, backgroundColor: palette.bg.page },
  emojiText: { fontSize: 22 },

  freqRow: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  freqCell: {
    flex: 1,
    marginHorizontal: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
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
  switchLabel: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  channelRow: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  channelLabel: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    flex: 1,
  },

  medalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7E6',
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  medalEmoji: {
    fontSize: 48,
    marginRight: spacing.md,
  },
  medalTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: '#8B5A00',
    marginBottom: 2,
  },
  medalSub: {
    fontSize: fontSize.xs,
    color: '#8B5A00',
  },

  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderRadius: radius.md,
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

  summaryBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: palette.bg.card,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  summaryText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    textAlign: 'center',
  },

  footer: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: palette.bg.card,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  footerBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnPrimary: {
    backgroundColor: palette.brand,
  },
  footerBtnSecondary: {
    backgroundColor: palette.bg.page,
    borderWidth: 1.5,
    borderColor: palette.brand,
  },
  footerBtnDisabled: { opacity: 0.5 },
  footerBtnPrimaryText: {
    color: '#fff',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  footerBtnSecondaryText: {
    color: palette.brand,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
});
