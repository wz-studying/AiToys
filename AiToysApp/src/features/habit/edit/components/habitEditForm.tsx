import React from 'react';
import { Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import {
  EMOJI_LIST,
  NAME_MAX,
  WEEKDAYS,
  type Frequency,
  type HabitFormState,
  validateHHmm,
} from '../model';
import { useHabitEditStyles } from '../styles';
import { spacing } from '@/styles/designTokens';

const FREQUENCIES: { id: Frequency; label: string; sub: string }[] = [
  { id: 'daily', label: '每天', sub: '固定时间提醒' },
  { id: 'weekly', label: '每周', sub: '选择星期 + 时间' },
  { id: 'custom', label: '自定义', sub: '高级设置' },
];

interface HabitEditFormProps {
  form: HabitFormState;
  patch: (value: Partial<HabitFormState>) => void;
}

export function HabitEditForm({ form, patch }: HabitEditFormProps) {
  const styles = useHabitEditStyles();
  const c = useSemanticColors();

  const nameValid = form.name.trim().length > 0 && form.name.trim().length <= NAME_MAX;
  const timeValid = validateHHmm(form.remindTimeText);

  return (
    <>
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
          onChangeText={(t) => patch({ name: t })}
          placeholder="给习惯起个名字"
          placeholderTextColor={c.textTertiary}
          maxLength={NAME_MAX}
          returnKeyType="next"
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>习惯图标</Text>
        <View style={styles.emojiRow}>
          {EMOJI_LIST.map((e) => {
            const active = form.icon === e;
            return (
              <TouchableOpacity
                key={e}
                style={[styles.emojiCell, active && styles.emojiCellActive]}
                onPress={() => patch({ icon: e })}
              >
                <Text style={styles.emojiText}>{e}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.previewRow}>
          <Text style={styles.previewIcon}>{form.icon}</Text>
          <Text style={styles.previewName}>{form.name.trim() || '（未命名）'}</Text>
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>频率</Text>
        <View style={styles.freqRow}>
          {FREQUENCIES.map((f) => {
            const active = form.frequency === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.freqCell, active && styles.freqCellActive]}
                onPress={() => patch({ frequency: f.id })}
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

        {form.frequency === 'weekly' ? (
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
                      patch({
                        weekdays: active
                          ? form.weekdays.filter((d) => d !== idx)
                          : [...form.weekdays, idx],
                      })
                    }
                  >
                    <Text style={[styles.weekText, active && styles.weekTextActive]}>{w}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {form.frequency === 'daily' || form.frequency === 'weekly' ? (
          <View style={{ marginTop: spacing.sm }}>
            <Text style={styles.fieldSubLabel}>时间（HH:mm）</Text>
            <TextInput
              style={[styles.input, !timeValid && styles.inputError]}
              value={form.remindTimeText}
              onChangeText={(t) => patch({ remindTimeText: t })}
              placeholder="19:00"
              placeholderTextColor={c.textTertiary}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </View>
        ) : null}

        {form.frequency === 'custom' ? (
          <View style={styles.tipBox}>
            <Text style={styles.tipEmoji}>⚙️</Text>
            <Text style={styles.tipText}>
              高级设置入口：按月重复 / 自定义间隔 — 后续版本开放
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.field}>
        <View style={styles.switchRow}>
          <Text style={styles.label}>开启提醒</Text>
          <Switch
            value={form.remindEnabled}
            onValueChange={(v) => patch({ remindEnabled: v })}
            trackColor={{ false: c.segmentBg, true: c.brand }}
          />
        </View>

        {form.remindEnabled ? (
          <>
            <View style={{ marginTop: spacing.sm }}>
              <Text style={styles.fieldSubLabel}>提醒时间</Text>
              <TextInput
                style={[styles.input, !timeValid && styles.inputError]}
                value={form.remindTimeText}
                onChangeText={(t) => patch({ remindTimeText: t })}
                placeholder="19:00"
                placeholderTextColor={c.textTertiary}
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
                  onValueChange={(v) => patch({ remindChannelApp: v })}
                  trackColor={{ false: c.segmentBg, true: c.brand }}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.channelLabel}>🤖 小智语音</Text>
                <Switch
                  value={form.remindChannelVoice}
                  onValueChange={(v) => patch({ remindChannelVoice: v })}
                  trackColor={{ false: c.segmentBg, true: c.brand }}
                />
              </View>
            </View>
          </>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>目标天数</Text>
        <TextInput
          style={styles.input}
          value={form.goalDaysText}
          onChangeText={(t) => patch({ goalDaysText: t.replace(/[^0-9]/g, '') })}
          placeholder="21"
          placeholderTextColor={c.textTertiary}
          keyboardType="number-pad"
          maxLength={4}
        />
        <Text style={styles.hint}>推荐：21 天养成习惯</Text>
      </View>
    </>
  );
}
