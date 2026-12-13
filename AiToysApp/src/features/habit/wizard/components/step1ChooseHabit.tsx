import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { spacing } from '@/styles/designTokens';
import type { SetWizardForm, WizardForm } from '../form';
import {
  AGE_RANGE_CONFIG,
  CATEGORY_CONFIG,
  EMOJI_LIST,
  HABIT_TEMPLATES,
  type HabitCategory,
} from '../templates';
import { useWizardStyles } from '../styles';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface Props {
  form: WizardForm;
  setForm: SetWizardForm;
  step1Done: boolean;
}

export function Step1ChooseHabit({ form, setForm, step1Done }: Props) {
  const styles = useWizardStyles();
  const c = useSemanticColors();
  const [activeCategory, setActiveCategory] = useState<HabitCategory | 'all'>('all');
  const [activeAge, setActiveAge] = useState<string>('all');

  const filteredTemplates = useMemo(
    () =>
      HABIT_TEMPLATES.filter((t) => {
        if (activeCategory !== 'all' && t.category !== activeCategory) return false;
        if (activeAge !== 'all' && t.ageRange && t.ageRange !== activeAge) return false;
        return true;
      }),
    [activeCategory, activeAge],
  );

  const categories: Array<{ id: HabitCategory | 'all'; label: string; icon: string }> = [
    { id: 'all', label: '全部', icon: '📋' },
    ...Object.entries(CATEGORY_CONFIG).map(([id, cfg]) => ({
      id: id as HabitCategory,
      label: cfg.label,
      icon: cfg.icon,
    })),
  ];

  const ageOptions = [
    { id: 'all', label: '全部' },
    ...Object.entries(AGE_RANGE_CONFIG).map(([id, cfg]) => ({ id, label: cfg.label })),
  ];

  const selectedTemplate = HABIT_TEMPLATES.find((t) => t.id === form.selectedTemplateId);

  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 1 · 选择习惯类型</Text>
      <Text style={styles.sectionSubtitle}>
        从常用模板中选择，或自定义一个属于孩子的习惯
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        <View style={styles.filterRow}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.filterChip, activeCategory === cat.id && styles.filterChipActive]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={styles.filterChipIcon}>{cat.icon}</Text>
              <Text
                style={[
                  styles.filterChipText,
                  activeCategory === cat.id && styles.filterChipTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        <View style={styles.filterRow}>
          {ageOptions.map((age) => (
            <TouchableOpacity
              key={age.id}
              style={[styles.ageChip, activeAge === age.id && styles.ageChipActive]}
              onPress={() => setActiveAge(age.id)}
            >
              <Text
                style={[styles.ageChipText, activeAge === age.id && styles.ageChipTextActive]}
              >
                {age.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.templateGrid}>
        {filteredTemplates.map((t) => {
          const active = form.selectedTemplateId === t.id;
          const catCfg = CATEGORY_CONFIG[t.category];
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.templateCell, active && styles.templateCellActive]}
              activeOpacity={0.7}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  selectedTemplateId: t.id,
                  customName: '',
                }))
              }
            >
              <View style={[styles.templateIconWrap, { backgroundColor: catCfg.color }]}>
                <Text style={styles.templateIcon}>{t.icon}</Text>
              </View>
              <Text style={[styles.templateName, active && styles.templateNameActive]}>
                {t.name}
              </Text>
              {t.tip && (
                <Text style={styles.templateTip} numberOfLines={1}>
                  {t.tip}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
        {filteredTemplates.length === 0 && (
          <View style={styles.emptyFilter}>
            <Text style={styles.emptyFilterText}>暂无符合条件的模板</Text>
            <TouchableOpacity
              onPress={() => {
                setActiveCategory('all');
                setActiveAge('all');
              }}
            >
              <Text style={styles.emptyFilterReset}>重置筛选</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      <Text style={styles.fieldLabel}>自定义习惯</Text>
      <View style={styles.customRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="给习惯起个名字"
          placeholderTextColor={c.textTertiary}
          value={form.customName}
          onChangeText={(t) =>
            setForm((prev) => ({ ...prev, customName: t, selectedTemplateId: null }))
          }
          maxLength={20}
        />
      </View>
      <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>选个 Emoji</Text>
      <View style={styles.emojiRow}>
        {EMOJI_LIST.map((e) => {
          const active = form.customIcon === e;
          return (
            <TouchableOpacity
              key={e}
              style={[styles.emojiCell, active && styles.emojiCellActive]}
              onPress={() =>
                setForm((prev) => ({ ...prev, customIcon: e, selectedTemplateId: null }))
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
            ? `✓ 已选择：${selectedTemplate?.name || form.customName}`
            : '⚠ 还没选择或输入习惯'}
        </Text>
      </View>
    </View>
  );
}
