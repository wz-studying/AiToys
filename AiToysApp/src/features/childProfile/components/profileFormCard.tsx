import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  getGenderLabel,
  getVoiceLabel,
  VOICE_OPTIONS,
  type ChildGender,
  type ChildStatus,
} from '@/api/childApi';
import { useSemanticColors } from '@/styles/useThemedStyles';
import type { ChildFormState } from '../useChildProfile';
import { useChildProfileStyles } from '../styles';
import { ProfileField } from './profileField';
import { statusMetaOf } from './profileHeroCard';

const GENDERS: { value: ChildGender; label: string; emoji: string }[] = [
  { value: 1, label: '男', emoji: '👦' },
  { value: 2, label: '女', emoji: '👧' },
  { value: 3, label: '其他', emoji: '🧒' },
];

interface ProfileFormCardProps {
  form: ChildFormState;
  editing: boolean;
  error: string;
  setField: <K extends keyof ChildFormState>(key: K, value: ChildFormState[K]) => void;
}

export function ProfileFormCard({ form, editing, error, setField }: ProfileFormCardProps) {
  const styles = useChildProfileStyles();
  const c = useSemanticColors();
  const statusMeta = statusMetaOf(c);

  return (
    <View style={styles.formCard}>
      <ProfileField
        label="出生日期"
        required
        editing={editing}
        displayValue={form.birthDate ? new Date(form.birthDate).toLocaleDateString('zh-CN') : '未填写'}
      >
        {editing ? (
          <TextInput
            style={styles.input}
            value={form.birthDate}
            onChangeText={(v) => setField('birthDate', v)}
            placeholder="YYYY-MM-DD（如 2020-05-12）"
            placeholderTextColor={c.textTertiary}
            keyboardType="numbers-and-punctuation"
          />
        ) : null}
      </ProfileField>

      <ProfileField label="性别" editing={editing} displayValue={getGenderLabel(form.gender)}>
        {editing ? (
          <View style={styles.optionRow}>
            {GENDERS.map((g) => (
              <Pressable
                key={g.value}
                onPress={() => setField('gender', g.value)}
                style={[styles.optionChip, form.gender === g.value && styles.optionChipActive]}
              >
                <Text style={styles.optionEmoji}>{g.emoji}</Text>
                <Text
                  style={[styles.optionText, form.gender === g.value && styles.optionTextActive]}
                >
                  {g.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ProfileField>

      <ProfileField
        label="性格 / 爱好"
        editing={editing}
        displayValue={form.personality || '未填写'}
      >
        {editing ? (
          <TextInput
            style={[styles.input, { minHeight: 60 }]}
            value={form.personality}
            onChangeText={(v) => setField('personality', v)}
            placeholder="如：活泼好动，喜欢恐龙"
            placeholderTextColor={c.textTertiary}
            multiline
            maxLength={100}
          />
        ) : null}
      </ProfileField>

      <ProfileField label="唤醒词" editing={editing} displayValue={form.wakeWord || '小伴小伴'}>
        {editing ? (
          <TextInput
            style={styles.input}
            value={form.wakeWord}
            onChangeText={(v) => setField('wakeWord', v)}
            placeholder="如：小伴小伴"
            placeholderTextColor={c.textTertiary}
            maxLength={20}
          />
        ) : null}
      </ProfileField>

      <ProfileField label="偏好音色" editing={editing} displayValue={getVoiceLabel(form.preferredVoice)}>
        {editing ? (
          <View style={styles.voiceGrid}>
            {VOICE_OPTIONS.map((v) => (
              <Pressable
                key={v.value}
                onPress={() => setField('preferredVoice', v.value)}
                style={[
                  styles.voiceChip,
                  form.preferredVoice === v.value && styles.voiceChipActive,
                ]}
              >
                <Text style={styles.voiceEmoji}>{v.emoji}</Text>
                <Text
                  style={[
                    styles.voiceLabel,
                    form.preferredVoice === v.value && styles.voiceLabelActive,
                  ]}
                >
                  {v.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ProfileField>

      <ProfileField
        label="情绪预警推送"
        editing={editing}
        displayValue={form.emotionAlertEnabled ? '已开启 ✅' : '已关闭 ❌'}
      >
        {editing ? (
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>
              {form.emotionAlertEnabled
                ? '当设备检测到情绪异常时通知家长'
                : '已关闭，家长收不到情绪预警'}
            </Text>
            <Pressable
              onPress={() => setField('emotionAlertEnabled', !form.emotionAlertEnabled)}
              style={[styles.switch, form.emotionAlertEnabled && styles.switchOn]}
            >
              <View
                style={[styles.switchThumb, form.emotionAlertEnabled && styles.switchThumbOn]}
              />
            </Pressable>
          </View>
        ) : null}
      </ProfileField>

      <ProfileField label="档案状态" editing={editing} displayValue={statusMeta[form.status].label}>
        {editing ? (
          <View style={styles.optionRow}>
            {([1, 2, 3] as ChildStatus[]).map((s) => {
              const m = statusMeta[s];
              return (
                <Pressable
                  key={s}
                  onPress={() => setField('status', s)}
                  style={[
                    styles.optionChip,
                    form.status === s && { backgroundColor: m.bg, borderColor: m.color },
                  ]}
                >
                  <Text style={[styles.optionText, form.status === s && { color: m.color }]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ProfileField>

      {editing ? (
        <ProfileField label="头像链接" editing displayValue={form.avatar || '未填写'}>
          <TextInput
            style={styles.input}
            value={form.avatar}
            onChangeText={(v) => setField('avatar', v)}
            placeholder="粘贴图片 URL（点击上方头像也可上传）"
            placeholderTextColor={c.textTertiary}
            autoCapitalize="none"
          />
        </ProfileField>
      ) : null}

      {error ? <Text style={styles.formError}>{error}</Text> : null}
    </View>
  );
}
