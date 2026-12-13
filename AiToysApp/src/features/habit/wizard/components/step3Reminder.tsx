import React from 'react';
import { Switch, Text, TextInput, View } from 'react-native';
import type { SetWizardForm, WizardForm } from '../form';
import { useWizardStyles } from '../styles';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface Props {
  form: WizardForm;
  setForm: SetWizardForm;
  step3Done: boolean;
}

export function Step3Reminder({ form, setForm, step3Done }: Props) {
  const styles = useWizardStyles();
  const c = useSemanticColors();
  return (
    <View>
      <Text style={styles.sectionTitle}>步骤 3 · 提醒设置</Text>
      <Text style={styles.sectionSubtitle}>设置提醒时间与方式（可选）</Text>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>开启提醒</Text>
        <Switch
          value={form.remindEnabled}
          onValueChange={(v) => setForm((prev) => ({ ...prev, remindEnabled: v }))}
          trackColor={{ false: c.borderStrong, true: c.brand }}
        />
      </View>

      {form.remindEnabled && (
        <>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>提醒时间</Text>
            <TextInput
              style={styles.input}
              value={form.remindTimeText}
              onChangeText={(t) => setForm((prev) => ({ ...prev, remindTimeText: t }))}
              placeholder="19:00"
              placeholderTextColor={c.textTertiary}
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
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, remindChannelApp: v }))
                  }
                  trackColor={{ false: c.borderStrong, true: c.brand }}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.channelLabel}>🤖 小智语音</Text>
                <Switch
                  value={form.remindChannelVoice}
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, remindChannelVoice: v }))
                  }
                  trackColor={{ false: c.borderStrong, true: c.brand }}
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
