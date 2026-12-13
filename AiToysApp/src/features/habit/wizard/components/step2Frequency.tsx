import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { Frequency, SetWizardForm, WizardForm } from '../form';
import { WEEKDAYS } from '../templates';
import { useWizardStyles } from '../styles';
import { useSemanticColors } from '@/styles/useThemedStyles';

const FREQUENCIES: { id: Frequency; label: string; sub: string }[] = [
  { id: 'daily', label: '每天', sub: '固定时间提醒' },
  { id: 'weekly', label: '每周', sub: '选择星期 + 时间' },
  { id: 'custom', label: '自定义', sub: '高级设置' },
];

interface Props {
  form: WizardForm;
  setForm: SetWizardForm;
  step2Done: boolean;
}

export function Step2Frequency({ form, setForm, step2Done }: Props) {
  const styles = useWizardStyles();
  const c = useSemanticColors();
  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 2 · 设置频率</Text>
      <Text style={styles.sectionSubtitle}>选择习惯的执行节奏</Text>

      <View style={styles.freqRow}>
        {FREQUENCIES.map((f) => {
          const active = form.frequency === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[styles.freqCell, active && styles.freqCellActive]}
              onPress={() => setForm((prev) => ({ ...prev, frequency: f.id }))}
              activeOpacity={0.7}
            >
              <Text style={[styles.freqLabel, active && styles.freqLabelActive]}>
                {f.label}
              </Text>
              <Text style={[styles.freqSub, active && styles.freqSubActive]}>{f.sub}</Text>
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
                      style={[styles.weekCell, active && styles.weekCellActive]}
                      onPress={() =>
                        setForm((prev) => ({
                          ...prev,
                          weekdays: active
                            ? prev.weekdays.filter((d) => d !== idx)
                            : [...prev.weekdays, idx],
                        }))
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

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>提醒时间（HH:mm）</Text>
            <TextInput
              style={styles.input}
              value={form.remindTimeText}
              onChangeText={(t) => setForm((prev) => ({ ...prev, remindTimeText: t }))}
              placeholder="19:00"
              placeholderTextColor={c.textTertiary}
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
