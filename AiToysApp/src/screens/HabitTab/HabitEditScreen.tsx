/**
 * 习惯编辑页面
 * 允许家长修改已有习惯的所有设置
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card } from '../../components/common';
import { useHabitStore } from '../../store/useHabitStoreV2';
import type { HabitFrequency, HabitStatus } from '../../types/state.types';

// 预设习惯模板（与新建习惯页一致）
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

interface FormData {
  name: string;
  icon: string;
  frequency: HabitFrequency;
  time: string;
  weekDays: number[];
  customInterval: number;
  reminderEnabled: boolean;
  reminderMinutes: number;
  reminderMethods: {
    app: boolean;
    voice: boolean;
  };
  targetDays: number;
}

interface Props {
  habitId: string;
  onBack?: () => void;
  onSaved?: () => void;
  onDeleted?: () => void;
}

export default function HabitEditScreen({ habitId, onBack, onSaved, onDeleted }: Props) {
  const insets = useSafeAreaInsets();
  const getHabitById = useHabitStore(state => state.getHabitById);
  const habit = getHabitById(habitId);

  // 初始化表单数据
  const initialFormData: FormData = {
    name: habit?.name || '',
    icon: habit?.icon || '',
    frequency: habit?.frequency || 'daily',
    time: habit?.time || '08:00',
    weekDays: habit?.weekDays || [],
    customInterval: habit?.targetDays || 1,
    reminderEnabled: true,
    reminderMinutes: 10,
    reminderMethods: {
      app: true,
      voice: true,
    },
    targetDays: habit?.totalDays || 21,
  };

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isDirty, setIsDirty] = useState(false);

  // 监听变化，标记为已修改
  useEffect(() => {
    setIsDirty(true);
  }, [formData]);

  // 验证表单
  const isValid = useMemo(() => {
    if (!formData.name.trim()) return false;
    if (!formData.icon.trim()) return false;
    if (!formData.time) return false;
    return true;
  }, [formData]);

  // 更新表单
  const updateForm = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  }, []);

  // 选择模板
  const handleSelectTemplate = useCallback((template: { name: string; icon: string }) => {
    updateForm('name', template.name);
    updateForm('icon', template.icon);
  }, [updateForm]);

  // 切换星期
  const toggleWeekDay = useCallback((day: number) => {
    const current = formData.weekDays;
    const updated = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day].sort((a, b) => a - b);
    updateForm('weekDays', updated);
  }, [formData.weekDays, updateForm]);

  // 返回
  const handleBack = useCallback(() => {
    if (isDirty) {
      Alert.alert(
        '确定放弃修改吗？',
        '您的修改将不会保存。',
        [
          { text: '继续编辑', style: 'cancel' },
          {
            text: '放弃',
            style: 'destructive',
            onPress: () => {
              if (onBack) onBack();
            },
          },
        ]
      );
    } else {
      if (onBack) onBack();
    }
  }, [isDirty, onBack]);

  // 保存
  const handleSave = useCallback(() => {
    if (!isValid) {
      Alert.alert('提示', '请填写完整信息');
      return;
    }

    console.log('保存习惯：', habitId, formData);
    Alert.alert('成功', '习惯已保存', [
      { text: '确定', onPress: () => onSaved?.() }
    ]);
  }, [isValid, habitId, formData, onSaved]);

  // 删除
  const handleDelete = useCallback(() => {
    Alert.alert(
      '确定要删除这个习惯吗？',
      '删除后无法恢复，所有打卡记录将被清除。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            console.log('删除习惯：', habitId);
            if (onDeleted) onDeleted();
          },
        },
      ]
    );
  }, [habitId, onDeleted]);

  if (!habit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>习惯不存在</Text>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.errorLink}>返回</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 头部 */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.headerButton} onPress={handleBack}>
          <Text style={styles.headerButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑习惯</Text>
        <TouchableOpacity
          style={[styles.saveButton, !isValid && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!isValid}
        >
          <Text style={[styles.saveButtonText, !isValid && styles.saveButtonTextDisabled]}>
            保存
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 习惯名称和图标 */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>习惯信息</Text>

          {/* 预设模板 */}
          <Text style={styles.fieldLabel}>选择预设模板</Text>
          <View style={styles.templateGrid}>
            {HABIT_TEMPLATES.map((template) => (
              <TouchableOpacity
                key={template.id}
                style={[
                  styles.templateItem,
                  formData.name === template.name && styles.templateItemSelected,
                ]}
                onPress={() => handleSelectTemplate(template)}
                activeOpacity={0.7}
              >
                <Text style={styles.templateIcon}>{template.icon}</Text>
                <Text style={[
                  styles.templateName,
                  formData.name === template.name && styles.templateNameSelected,
                ]}>
                  {template.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 自定义名称 */}
          <Text style={styles.fieldLabel}>或自定义习惯</Text>
          <View style={styles.customRow}>
            <TouchableOpacity
              style={styles.emojiButton}
              onPress={() => {
                const emojis = ['🌟', '⭐', '🎯', '🎨', '🎮', '🎵', '🌈', '🦋'];
                const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
                updateForm('icon', randomEmoji);
              }}
            >
              <Text style={styles.emojiText}>{formData.icon || '➕'}</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.nameInput}
              placeholder="输入习惯名称"
              placeholderTextColor={theme.colors.textSecondary}
              value={formData.name}
              onChangeText={(text) => updateForm('name', text)}
            />
          </View>
        </Card>

        {/* 频率设置 */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>频率设置</Text>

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
          <Text style={styles.fieldLabel}>执行时间</Text>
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

          {/* 星期选择 */}
          {formData.frequency === 'weekly' && (
            <View style={styles.weekdaySection}>
              <Text style={styles.fieldLabel}>选择星期</Text>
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
            </View>
          )}
        </Card>

        {/* 提醒设置 */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>提醒设置</Text>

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
              <Text style={styles.fieldLabel}>提醒时间</Text>
              <View style={styles.reminderTimeButtons}>
                {[5, 10, 30].map((mins) => (
                  <TouchableOpacity
                    key={mins}
                    style={[
                      styles.reminderTimeButton,
                      formData.reminderMinutes === mins && styles.reminderTimeButtonSelected,
                    ]}
                    onPress={() => updateForm('reminderMinutes', mins)}
                  >
                    <Text style={styles.reminderTimeText}>提前{mins}分钟</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>提醒方式</Text>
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
                  ]}>App推送</Text>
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
                  ]}>小智语音</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </Card>

        {/* 目标设置 */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>目标设置</Text>

          <View style={styles.goalRow}>
            <Text style={styles.goalLabel}>目标天数</Text>
            <View style={styles.goalControls}>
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
        </Card>

        {/* 删除习惯 */}
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>🗑️ 删除此习惯</Text>
        </TouchableOpacity>
      </ScrollView>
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
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonText: {
    fontSize: 24,
    color: theme.colors.text,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  saveButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  saveButtonTextDisabled: {
    color: theme.colors.textSecondary,
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },

  // 通用卡片样式
  section: {
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  fieldLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },

  // 模板网格
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  templateItem: {
    width: '30%',
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  templateItemSelected: {
    borderColor: theme.colors.primary,
  },
  templateIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  templateName: {
    fontSize: 12,
    color: theme.colors.text,
  },
  templateNameSelected: {
    color: theme.colors.primary,
    fontWeight: '600',
  },

  // 自定义输入
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  emojiButton: {
    width: 56,
    height: 56,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  emojiText: {
    fontSize: 28,
  },
  nameInput: {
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
    gap: theme.spacing.sm,
  },
  frequencyOption: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  frequencyOptionSelected: {
    borderColor: theme.colors.primary,
  },
  frequencyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  frequencyLabelSelected: {
    color: theme.colors.primary,
  },
  frequencyDesc: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },

  // 时间选择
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
  weekdaySection: {
    marginTop: theme.spacing.md,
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
    fontSize: 13,
    color: theme.colors.text,
    fontWeight: '500',
  },
  weekdayTextSelected: {
    color: '#FFFFFF',
  },

  // 提醒设置
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderLabel: {
    fontSize: 16,
    color: theme.colors.text,
  },
  reminderOptions: {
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
    borderColor: theme.colors.primary,
  },
  methodIcon: {
    fontSize: 18,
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
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  goalLabel: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  goalControls: {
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
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },

  // 删除按钮
  deleteButton: {
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
  },
  deleteButtonText: {
    fontSize: 15,
    color: theme.colors.danger,
  },

  // 错误状态
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  errorLink: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '500',
  },
});
