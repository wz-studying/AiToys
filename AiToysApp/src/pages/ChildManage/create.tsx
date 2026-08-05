/**
 * 创建儿童档案页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/common';
import { PageLoading } from '@/components/common/LoadingKit';
import { useChildStore, alert } from '@/store';
import type { CreateChildRequest } from '@/api/child';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';

const MAX_BIRTH_DATE = () => {
  const d = new Date();
  return new Date(d.getFullYear() - 18, d.getMonth(), d.getDate());
};

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CreateChildPage() {
  const router = useRouter();
  const { createChild, isLoading } = useChildStore();

  const [formData, setFormData] = useState<CreateChildRequest>({
    childName: '',
    gender: undefined,
    birthDate: '',
    personality: '',
  });
  const [wakeWord, setWakeWord] = useState('小伴小伴');
  const [alertEnabled, setAlertEnabled] = useState(true);

  const handleGenderSelect = (gender: 1 | 2 | 3) => {
    setFormData((prev) => ({ ...prev, gender }));
  };

  const handleBirthDateChange = (text: string) => {
    let v = text.replace(/[^0-9-]/g, '').slice(0, 10);
    if (v.length === 4 && formData.birthDate.length < 4) v += '-';
    if (v.length === 7 && formData.birthDate.length < 7) v += '-';
    setFormData((prev) => ({ ...prev, birthDate: v }));
  };

  const validateBirthDate = (bd: string): string | null => {
    if (!bd) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return '出生日期格式应为 YYYY-MM-DD';
    const d = new Date(bd);
    if (Number.isNaN(d.getTime())) return '出生日期不合法';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d > today) return '出生日期不能晚于今天';
    const age =
      today.getFullYear() - d.getFullYear() -
      (today.getMonth() < d.getMonth() ||
      (today.getMonth() === d.getMonth() && today.getDate() < d.getDate())
        ? 1 : 0);
    if (age > 18) return '儿童年龄不能超过18岁';
    return null;
  };

  const handleSubmit = async () => {
    if (!formData.childName.trim()) {
      alert.show('提示', '请输入儿童姓名');
      return;
    }
    const bdErr = validateBirthDate(formData.birthDate);
    if (bdErr) {
      alert.show('提示', bdErr);
      return;
    }

    const success = await createChild(formData);
    if (success) {
      alert.show('成功', '儿童档案创建成功', [
        { text: '确定', onPress: () => router.back() },
      ]);
    } else {
      alert.show('错误', '创建失败，请重试');
    }
  };

  const getGenderIcon = (gender: number | undefined) => {
    switch (gender) {
      case 1: return '👦';
      case 2: return '👧';
      case 3: return '👶';
      default: return '❓';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>添加儿童</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 姓名 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>姓名 <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            placeholder="请输入儿童姓名"
            placeholderTextColor="#999"
            value={formData.childName}
            onChangeText={(text) => setFormData((prev) => ({ ...prev, childName: text }))}
            maxLength={30}
          />
        </View>

        {/* 性别 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>性别</Text>
          <View style={styles.genderContainer}>
            {([1, 2, 3] as const).map((gender) => (
              <TouchableOpacity
                key={gender}
                style={[
                  styles.genderOption,
                  formData.gender === gender && styles.genderOptionSelected,
                ]}
                onPress={() => handleGenderSelect(gender)}
              >
                <Text style={styles.genderIcon}>{getGenderIcon(gender)}</Text>
                <Text
                  style={[
                    styles.genderText,
                    formData.gender === gender && styles.genderTextSelected,
                  ]}
                >
                  {gender === 1 ? '男孩' : gender === 2 ? '女孩' : '其他'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 出生日期 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            出生日期{' '}
            <Text style={styles.optionalHint}>
              （不能超过18岁，如 {formatDate(MAX_BIRTH_DATE())}）
            </Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD（可选）"
            placeholderTextColor="#999"
            value={formData.birthDate}
            onChangeText={handleBirthDateChange}
            maxLength={10}
            keyboardType="numbers-and-punctuation"
          />
        </View>

        {/* 性格特点 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>性格特点</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="描述孩子的性格特点，如：活泼好动、喜欢阅读..."
            placeholderTextColor="#999"
            value={formData.personality}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, personality: text }))
            }
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
          <Text style={styles.hint}>
            这些信息将帮助AI更好地与孩子交流
          </Text>
        </View>

        {/* 唤醒词 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>唤醒词</Text>
          <TextInput
            style={styles.input}
            placeholder="设备唤醒词，如：小伴小伴"
            placeholderTextColor={palette.text.tertiary}
            value={wakeWord}
            onChangeText={setWakeWord}
            maxLength={20}
          />
          <Text style={styles.hint}>孩子通过喊出唤醒词来激活AI玩具对话</Text>
        </View>

        {/* 情绪预警推送 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>情绪预警推送</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchTitle}>开启预警通知</Text>
              <Text style={styles.hint}>当孩子情绪波动时推送提醒</Text>
            </View>
            <Switch
              value={alertEnabled}
              onValueChange={setAlertEnabled}
              trackColor={{ false: palette.border.default, true: palette.primaryLight }}
              thumbColor={alertEnabled ? palette.primary : palette.gray[400]}
            />
          </View>
        </View>

        {/* 提交按钮 */}
        <View style={styles.buttonContainer}>
          <Button
            title="保存宝贝信息"
            variant="primary"
            size="large"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!formData.childName.trim()}
          />
        </View>
      </ScrollView>

      {isLoading && <PageLoading visible={isLoading} text="保存中..." />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.default,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: palette.primary,
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  placeholder: {
    width: 40,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.huge,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
  },
  required: {
    color: palette.danger,
  },
  optionalHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    fontWeight: fontWeight.regular,
  },
  input: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.button,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: palette.text.primary,
    borderWidth: 1,
    borderColor: palette.border.default,
  },
  textArea: {
    height: 88,
    paddingTop: spacing.sm,
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  genderContainer: {
    flexDirection: 'row',
  },
  genderOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.button,
    padding: spacing.sm,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: palette.border.default,
  },
  genderOptionSelected: {
    borderColor: palette.primary,
    backgroundColor: palette.primaryLight,
  },
  genderIcon: {
    fontSize: 20,
    marginRight: spacing.xs,
  },
  genderText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  genderTextSelected: {
    color: palette.primary,
    fontWeight: fontWeight.bold,
  },
  buttonContainer: {
    marginTop: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.button,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.border.default,
  },
  switchInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  switchTitle: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xxs,
  },
});
