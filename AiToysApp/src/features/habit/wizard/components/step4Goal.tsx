import React from 'react';
import { Text, TextInput, View } from 'react-native';
import type { SetWizardForm, WizardForm } from '../form';
import { pickMedal } from '../templates';
import { useWizardStyles } from '../styles';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface Props {
  form: WizardForm;
  setForm: SetWizardForm;
  step4Done: boolean;
}

export function Step4Goal({ form, setForm, step4Done }: Props) {
  const styles = useWizardStyles();
  const c = useSemanticColors();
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
          onChangeText={(t) =>
            setForm((prev) => ({ ...prev, goalDaysText: t.replace(/[^0-9]/g, '') }))
          }
          placeholder="21"
          placeholderTextColor={c.textTertiary}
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
