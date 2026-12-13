
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { Button } from '@/components/common';
import { PageHeader } from '@/components/common';
import { MSG } from '@/constants/messages';
import {
  radius,
  spacing,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';

export default function ChangePasswordPage() {
  const styles = useStyles();
  const c = useSemanticColors();
  const router = useRouter();
  const { changePassword, isLoading } = useAuthStore();

  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSubmit = useCallback(async () => {
    setFieldError(null);

    if (!oldPwd) {
      toast.warning('请输入当前密码');
      return;
    }
    if (!newPwd) {
      toast.warning('请输入新密码');
      return;
    }
    if (newPwd.length < 6) {
      toast.warning('新密码至少 6 位');
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.warning('两次新密码输入不一致');
      return;
    }

    const ok = await changePassword(oldPwd, newPwd);
    if (ok) {
      toast.success('密码修改成功', '下次登录请使用新密码');
      router.back();
    } else {
      toast.error('修改失败', MSG.WrongCredential);
    }
  }, [oldPwd, newPwd, confirmPwd, changePassword, router]);

  const InputField = ({
    label,
    value,
    onChange,
    placeholder,
    secure,
    autoComplete,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
    secure?: boolean;
    autoComplete?: string;
  }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={c.textTertiary}
          secureTextEntry={secure}
          autoComplete={autoComplete as any}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isLoading}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader
        title="修改密码"
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 顶部图标区 */}
          <View style={styles.heroWrap}>
            <View style={styles.heroIcon}>
              <Text style={styles.heroEmoji}>🔑</Text>
            </View>
            <Text style={styles.heroTitle}>设置新密码</Text>
            <Text style={styles.heroDesc}>
              为保障账号安全，建议使用字母、数字组合的密码
            </Text>
          </View>

          {/* 表单 */}
          <View style={styles.form}>
            <InputField
              label="当前密码"
              value={oldPwd}
              onChange={setOldPwd}
              placeholder="请输入当前密码"
              secure
              autoComplete="password"
            />
            <InputField
              label="新密码"
              value={newPwd}
              onChange={setNewPwd}
              placeholder="请输入新密码（至少 6 位）"
              secure
              autoComplete="new-password"
            />
            <InputField
              label="确认新密码"
              value={confirmPwd}
              onChange={setConfirmPwd}
              placeholder="请再次输入新密码"
              secure
              autoComplete="new-password"
            />

            {fieldError ? (
              <Text style={styles.fieldError}>{fieldError}</Text>
            ) : null}
          </View>

          {/* 提示 */}
          <View style={styles.tips}>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>新密码至少 6 位</Text>
            </View>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>建议使用字母 + 数字组合</Text>
            </View>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>新密码不能与当前密码相同</Text>
            </View>
          </View>
        </ScrollView>

        {/* 底部按钮 */}
        <View style={styles.footer}>
          <Button
            title="确认修改"
            variant="brand"
            size="lg"
            block
            loading={isLoading}
            disabled={isLoading}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },

  // Hero
  heroWrap: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroEmoji: {
    fontSize: 36,
  },
  heroTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginBottom: spacing.xxs,
  },
  heroDesc: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // 表单
  form: {
    backgroundColor: c.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: c.textPrimary,
    marginBottom: spacing.xs,
  },
  inputWrap: {
    backgroundColor: c.cardAlt,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
  },
  input: {
    height: 48,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: c.textPrimary,
  },
  fieldError: {
    fontSize: fontSize.sm,
    color: c.danger,
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },

  // 提示
  tips: {
    backgroundColor: c.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  tipIcon: {
    fontSize: fontSize.sm,
    color: c.success,
    marginRight: spacing.xs,
    width: 16,
    textAlign: 'center',
  },
  tipText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },

  // 底部
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: c.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.divider,
  },
});

const useStyles = createThemedStyles(makeStyles);

