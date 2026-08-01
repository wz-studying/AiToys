/**
 * 新建习惯页面
 * 四步表单：选择类型 → 设置频率 → 设置提醒 → 目标设置
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card } from '../../components/common';
import { useHabitStore } from '../../store/useHabitStoreV2';
import type { HabitFrequency } from '../../types/state.types';

// 预设习惯模板
const HABIT_TEMPLATES = [
  { id: 'wakeup', name: '起床', icon: '🛏️' },
  { id: 'brush', name: '刷牙', icon: '🪥' },
  { id: 'reading', name: '读书', icon: '📚' },
  { id: 'exercise', name: '运动', icon: '🏃' },
  { id: 'tidy', name: '整理玩具', icon: '🧸' },
  { id: 'story', name: '睡前故事', icon: '📖' },
];

// 频率选项
const FREQUENCY_OPTIONS: { type: HabitFrequency; label: string; desc: string }[] = [
  { type: 'daily', label: '每天', desc: '固定时间执行' },
  { type: 'weekly', label: '每周', desc: '选择特定星期' },
  { type: 'custom', label: '自定义', desc: '设置间隔天数' },
];

// 星期选项
const WEEK_DAYS = ['一', '二', '三', '四', '五', '六', '日'];

// 步骤配置
const STEPS = [
  { key: 'type', title: '选择习惯类型' },
  { key: 'frequency', title: '设置频率' },
  { key: 'reminder', title: '设置提醒' },
  { key: 'goal', title: '目标设置' },
];

interface FormData {
  // 步骤1：类型
  templateId: string;
  customName: string;
  customIcon: string;
  // 步骤2：频率
  frequency: HabitFrequency;
  time: string;
  weekDays: number[];
  customInterval: number;
  // 步骤3：提醒
  reminderEnabled: boolean;
  reminderMinutes: number;
  reminderMethods: {
    app: boolean;
    voice: boolean;
  };
  // 步骤4：目标
  targetDays: number;
}

const initialFormData: FormData = {
  templateId: '',
  customName: '',
  customIcon: '',
  frequency: 'daily',
  time: '08:00',
  weekDays: [],
  customInterval: 1,
  reminderEnabled: false,
  reminderMinutes: 10,
  reminderMethods: {
    app: true,
    voice: true,
  },
  targetDays: 21,
};

export default function CreateHabitScreen() {
  const insets = useSafeAreaInsets();
  const addHabit = useHabitStore(state => state.addHabit);

  const [formData, setFormData] = useState<FormData>(initialFormData);

  // 计算选中的模板
  const selectedTemplate = useMemo(() => {
    if (formData.templateId) {
      return HABIT_TEMPLATES.find(t => t.id === formData.templateId);
    }
    return null;
  }, [formData.templateId]);

  // 判断是否是自定义输入
  const isCustomInput = !formData.templateId && (formData.customName || formData.customIcon);

  // 是否使用自定义名称
  const useCustomName = !formData.templateId;

  // 获取习惯名称
  const habitName = useMemo(() => {
    if (formData.templateId) {
      return selectedTemplate?.name || '';
    }
    return formData.customName;
  }, [formData.templateId, selectedTemplate, formData.customName]);

  // 获取习惯图标
  const habitIcon = useMemo(() => {
    if (formData.templateId) {
      return selectedTemplate?.icon || '';
    }
    return formData.customIcon;
  }, [formData.templateId, selectedTemplate, formData.customIcon]);

  // 验证表单
  const isValid = useMemo(() => {
    // 步骤1必须有名称和图标
    if (!habitName.trim() || !habitIcon.trim()) return false;
    // 步骤2必须设置
    if (!formData.time) return false;
    return true;
  }, [habitName, habitIcon, formData.time]);

  // 更新表单数据
  const updateForm = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  }, []);

  // 选择模板
  const handleSelectTemplate = useCallback((templateId: string) => {
    updateForm('templateId', templateId);
    updateForm('customName', '');
    updateForm('customIcon', '');
  }, [updateForm]);

  // 切换星期
  const toggleWeekDay = useCallback((day: number) => {
    const current = formData.weekDays;
    const updated = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day].sort((a, b) => a - b);
    updateForm('weekDays', updated);
  }, [formData.weekDays, updateForm]);

  // 关闭页面
  const handleClose = useCallback(() => {
    // 检查是否有输入
    const hasInput = formData.templateId ||
      formData.customName ||
      formData.customIcon ||
      formData.reminderEnabled ||
      formData.targetDays !== 21;

    if (hasInput) {
      Alert.alert(
        '确定放弃创建吗？',
        '您填写的内容将不会保存。',
        [
          { text: '继续编辑', style: 'cancel' },
          {
            text: '放弃',
            style: 'destructive',
            onPress: () => console.log('放弃创建习惯'),
          },
        ]
      );
    } else {
      console.log('关闭创建习惯页面');
    }
  }, [formData]);

  // 创建习惯
  const handleCreate = useCallback(() => {
    if (!isValid) return;

    addHabit({
      name: habitName,
      icon: habitIcon,
      frequency: formData.frequency,
      time: formData.time,
      streak: 0,
      progress: 0,
      status: 'active',
      totalDays: formData.targetDays,
      completedDays: 0,
      weekDays: formData.frequency === 'weekly' ? formData.weekDays : undefined,
      targetDays: formData.frequency === 'custom' ? formData.customInterval : undefined,
    });

    console.log('创建习惯成功');
  }, [isValid, habitName, habitIcon, formData, addHabit]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 头部 */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>新建习惯</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===== 步骤1：选择习惯类型 ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 选择习惯类型</Text>
          <Text style={styles.sectionSubtitle}>选择或创建一个新习惯</Text>

          {/* 预设模板网格 */}
          <View style={styles.templateGrid}>
            {HABIT_TEMPLATES.map((template) => (
              <TouchableOpacity
                key={template.id}
                style={[
                  styles.templateItem,
                  formData.templateId === template.id && styles.templateItemSelected,
                ]}
                onPress={() => handleSelectTemplate(template.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.templateIcon}>{template.icon}</Text>
                <Text style={[
                  styles.templateName,
                  formData.templateId === template.id && styles.templateNameSelected,
                ]}>
                  {template.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 自定义选项 */}
          <Card style={styles.customSection}>
            <Text style={styles.customLabel}>或自定义习惯</Text>
            <View style={styles.customInputs}>
              <TouchableOpacity
                style={[
                  styles.emojiPicker,
                  isCustomInput && styles.emojiPickerActive,
                ]}
                onPress={() => {
                  // 简单模拟：随机选择一个emoji
                  const emojis = ['🌟', '⭐', '🎯', '🎨', '🎮', '🎵', '🌈', '🦋'];
                  updateForm('customIcon', emojis[Math.floor(Math.random() * emojis.length)]);
                }}
              >
                <Text style={styles.emojiText}>{formData.customIcon || '➕'}</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.customInput}
                placeholder="输入习惯名称"
                placeholderTextColor={theme.colors.textSecondary}
                value={formData.customName}
                onChangeText={(text) => {
                  updateForm('templateId', '');
                  updateForm('customName', text);
                }}
              />
            </View>
          </Card>
        </View>

        {/* ===== 步骤2：设置频率 ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⏰ 设置频率</Text>

          {/* 频率选项 */}
          <View style={styles.frequencyOptions}>
            {FREQUENCY_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.type}
                style={[
                  styles.frequencyOption,
                  formData.frequency === option.type && styles.frequencyOptionSelected,
                ]}
                onPress={() => updateForm('frequency', option.type)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.frequencyLabel,
                  formData.frequency === option.type && styles.frequencyLabelSelected,
                ]}>
                  {option.label}
                </Text>
                <Text style={styles.frequencyDesc}>{option.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 时间选择 */}
          <Card style={styles.timeSelector}>
            <Text style={styles.timeLabel}>执行时间</Text>
            <View style={styles.timeButtons}>
              {['07:00', '08:00', '12:00', '20:00', '21:00'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.timeButton,
                    formData.time === t && styles.timeButtonSelected,
                  ]}
                  onPress={() => updateForm('time', t)}
                >
                  <Text style={[
                    styles.timeButtonText,
                    formData.time === t && styles.timeButtonTextSelected,
                  ]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* 星期选择（仅每周） */}
          {formData.frequency === 'weekly' && (
            <Card style={styles.weekdaySelector}>
              <Text style={styles.weekdayLabel}>选择星期</Text>
              <View style={styles.weekdayButtons}>
                {WEEK_DAYS.map((day, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.weekdayButton,
                      formData.weekDays.includes(index + 1) && styles.weekdayButtonSelected,
                    ]}
                    onPress={() => toggleWeekDay(index + 1)}
                  >
                    <Text style={[
                      styles.weekdayText,
                      formData.weekDays.includes(index + 1) && styles.weekdayTextSelected,
                    ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}
        </View>

        {/* ===== 步骤3：设置提醒 ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 设置提醒</Text>

          <Card style={styles.reminderCard}>
            <View style={styles.reminderHeader}>
              <Text style={styles.reminderLabel}>开启提醒</Text>
              <Switch
                value={formData.reminderEnabled}
                onValueChange={(value) => updateForm('reminderEnabled', value)}
                trackColor={{ false: theme.colors.border, true: theme.colors.primaryLight }}
                thumbColor={formData.reminderEnabled ? theme.colors.primary : '#f4f3f4'}
              />
            </View>

            {formData.reminderEnabled && (
              <View style={styles.reminderOptions}>
                <Text style={styles.reminderOptionLabel}>提醒时间</Text>
                <View style={styles.reminderTimeButtons}>
                  <TouchableOpacity
                    style={[styles.reminderTimeButton, formData.reminderMinutes === 5 && styles.reminderTimeButtonSelected]}
                    onPress={() => updateForm('reminderMinutes', 5)}
                  >
                    <Text style={styles.reminderTimeText}>提前5分钟</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.reminderTimeButton, formData.reminderMinutes === 10 && styles.reminderTimeButtonSelected]}
                    onPress={() => updateForm('reminderMinutes', 10)}
                  >
                    <Text style={styles.reminderTimeText}>提前10分钟</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.reminderTimeButton, formData.reminderMinutes === 30 && styles.reminderTimeButtonSelected]}
                    onPress={() => updateForm('reminderMinutes', 30)}
                  >
                    <Text style={styles.reminderTimeText}>提前30分钟</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.reminderOptionLabel}>提醒方式</Text>
                <View style={styles.methodButtons}>
                  <TouchableOpacity
                    style={[
                      styles.methodButton,
                      formData.reminderMethods.app && styles.methodButtonSelected,
                    ]}
                    onPress={() => updateForm('reminderMethods', {
                      ...formData.reminderMethods,
                      app: !formData.reminderMethods.app,
                    })}
                  >
                    <Text style={styles.methodIcon}>📱</Text>
                    <Text style={[
                      styles.methodText,
                      formData.reminderMethods.app && styles.methodTextSelected,
                    ]}>
                      App推送
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.methodButton,
                      formData.reminderMethods.voice && styles.methodButtonSelected,
                    ]}
                    onPress={() => updateForm('reminderMethods', {
                      ...formData.reminderMethods,
                      voice: !formData.reminderMethods.voice,
                    })}
                  >
                    <Text style={styles.methodIcon}>🤖</Text>
                    <Text style={[
                      styles.methodText,
                      formData.reminderMethods.voice && styles.methodTextSelected,
                    ]}>
                      小智语音
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* ===== 步骤4：目标设置 ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 目标设置</Text>

          <Card style={styles.goalCard}>
            <View style={styles.goalItem}>
              <Text style={styles.goalLabel}>目标天数</Text>
              <View style={styles.goalInputContainer}>
                <TouchableOpacity
                  style={styles.goalButton}
                  onPress={() => updateForm('targetDays', Math.max(7, formData.targetDays - 7))}
                >
                  <Text style={styles.goalButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.goalValue}>{formData.targetDays}</Text>
                <TouchableOpacity
                  style={styles.goalButton}
                  onPress={() => updateForm('targetDays', Math.min(365, formData.targetDays + 7))}
                >
                  <Text style={styles.goalButtonText}>+</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.goalUnit}>天</Text>
            </View>

            {/* 勋章预览 */}
            <View style={styles.medalPreview}>
              <Text style={styles.medalLabel}>奖励勋章预览</Text>
              <View style={styles.medalContainer}>
                <Text style={styles.medalIcon}>🏆</Text>
                <Text style={styles.medalName}>
                  {habitName || '新习惯'}达人
                </Text>
                <Text style={styles.medalDesc}>
                  连续{formData.targetDays}天完成
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* 底部占位 */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* 底部创建按钮 */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + theme.spacing.md }]}>
        <TouchableOpacity
          style={[styles.createButton, !isValid && styles.createButtonDisabled]}
          onPress={handleCreate}
          disabled={!isValid}
          activeOpacity={0.8}
        >
          <Text style={[styles.createButtonText, !isValid && styles.createButtonTextDisabled]}>
            ✓ 创建习惯
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    fontSize: 20,
    color: theme.colors.text,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  headerPlaceholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },

  // 模板网格
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  templateItem: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  templateItemSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.highlight,
  },
  templateIcon: {
    fontSize: 32,
    marginBottom: theme.spacing.xs,
  },
  templateName: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  templateNameSelected: {
    color: theme.colors.primary,
    fontWeight: '600',
  },

  // 自定义区域
  customSection: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  customLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  customInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  emojiPicker: {
    width: 56,
    height: 56,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  emojiPickerActive: {
    borderColor: theme.colors.primary,
  },
  emojiText: {
    fontSize: 28,
  },
  customInput: {
    flex: 1,
    height: 56,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    paddingHorizontal: theme.spacing.lg,
    fontSize: 16,
    color: theme.colors.text,
  },

  // 频率选项
  frequencyOptions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  frequencyOption: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  frequencyOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.highlight,
  },
  frequencyLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  frequencyLabelSelected: {
    color: theme.colors.primary,
  },
  frequencyDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  // 时间选择
  timeSelector: {
    padding: theme.spacing.lg,
  },
  timeLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  timeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  timeButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.small,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  timeButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  timeButtonText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  timeButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // 星期选择
  weekdaySelector: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.lg,
  },
  weekdayLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  weekdayButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekdayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.highlight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  weekdayButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  weekdayText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  weekdayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // 提醒设置
  reminderCard: {
    padding: theme.spacing.lg,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderLabel: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
  },
  reminderOptions: {
    marginTop: theme.spacing.lg,
  },
  reminderOptionLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  reminderTimeButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  reminderTimeButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.small,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  reminderTimeButtonSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  reminderTimeText: {
    fontSize: 13,
    color: theme.colors.text,
  },
  methodButtons: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  methodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.sm,
  },
  methodButtonSelected: {
    backgroundColor: theme.colors.highlight,
    borderColor: theme.colors.primary,
  },
  methodIcon: {
    fontSize: 20,
  },
  methodText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  methodTextSelected: {
    color: theme.colors.primary,
    fontWeight: '500',
  },

  // 目标设置
  goalCard: {
    padding: theme.spacing.lg,
  },
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  goalLabel: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
    flex: 1,
  },
  goalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  goalButton: {
    width: 36,
    height: 36,
    backgroundColor: theme.colors.highlight,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalButtonText: {
    fontSize: 20,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  goalValue: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.text,
    minWidth: 50,
    textAlign: 'center',
  },
  goalUnit: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },

  // 勋章预览
  medalPreview: {
    alignItems: 'center',
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  medalLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  medalContainer: {
    alignItems: 'center',
    backgroundColor: theme.colors.highlight,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.medium,
  },
  medalIcon: {
    fontSize: 48,
    marginBottom: theme.spacing.sm,
  },
  medalName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  medalDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // 底部按钮
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  createButton: {
    height: 52,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: theme.colors.textLight,
  },
  createButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  createButtonTextDisabled: {
    color: theme.colors.textSecondary,
  },
});
