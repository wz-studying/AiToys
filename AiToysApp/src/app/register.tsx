
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, alert } from '@/store';
import { BTN, PAGE_TITLE, REGISTER_PAGE } from '@/constants/messages';
import { Button, PageHeader } from '@/components/common';
import { boxShadowOf } from '@/styles/shadow';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
type FieldKey = 'username' | 'email' | 'password' | 'confirmPassword' | 'nickname' | 'phone';

// ---------- 校验规则 ----------
const USERNAME_RE = /^[A-Za-z0-9]{4,20}$/;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^1[3-9]\d{9}$/;

const validateField = (
  key: FieldKey,
  value: string,
  all: { password?: string }
): string => {
  switch (key) {
    case 'username':
      if (!value.trim()) return REGISTER_PAGE.ValidateUsername;
      if (!USERNAME_RE.test(value.trim()))
        return REGISTER_PAGE.ValidateUsernameFormat;
      return '';
    case 'email':
      if (!value.trim()) return REGISTER_PAGE.ValidateEmail;
      if (!EMAIL_RE.test(value.trim())) return REGISTER_PAGE.ValidateEmailFormat;
      return '';
    case 'password':
      if (!value) return REGISTER_PAGE.ValidatePassword;
      if (value.length < 6) return REGISTER_PAGE.ValidatePasswordMin;
      return '';
    case 'confirmPassword': {
      if (!value) return REGISTER_PAGE.ValidatePasswordConfirm;
      if (value !== all.password) return REGISTER_PAGE.ValidatePasswordMismatch;
      return '';
    }
    case 'nickname':
      if (value.length > 20) return REGISTER_PAGE.ValidateNickname;
      return '';
    case 'phone':
      if (value && !PHONE_RE.test(value)) return REGISTER_PAGE.ValidatePhone;
      return '';
  }
};

// 密码强度：长度 + 字符种类
const passwordStrength = (pwd: string): 0 | 1 | 2 | 3 => {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
  if (score >= 3) return 3;
  if (score === 2) return 2;
  return 1;
};

const STRENGTH_LABEL = ['', '弱', '中', '强'];

const EMPTY_ERRORS: Record<FieldKey, string> = {
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  phone: '',
};
const EMPTY_TOUCHED: Record<FieldKey, boolean> = {
  username: false,
  email: false,
  password: false,
  confirmPassword: false,
  nickname: false,
  phone: false,
};

export default function RegisterPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { register, isLoading } = useAuthStore();

  // === 所有 hooks 必须放在组件顶层、return 之前，且顺序稳定 ===
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    phone: '',
  });
  const [errors, setErrors] = useState<Record<FieldKey, string>>(EMPTY_ERRORS);
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>(EMPTY_TOUCHED);
  const [focused, setFocused] = useState<FieldKey | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const usernameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const nicknameRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);

  const strength = useMemo(
    () => passwordStrength(form.password),
    [form.password]
  );

  const strengthColors = useMemo(
    () => [c.border, c.danger, c.warning, c.success],
    [c]
  );

  const setField = useCallback(
    (key: FieldKey, value: string) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      if (errors[key]) setErrors((p) => ({ ...p, [key]: '' }));
      if (submitError) setSubmitError('');
    },
    [errors, submitError]
  );

  const blurValidate = useCallback(
    (key: FieldKey) => {
      setFocused(null);
      setTouched((p) => ({ ...p, [key]: true }));
      const msg = validateField(key, form[key], { password: form.password });
      setErrors((p) => ({ ...p, [key]: msg }));
    },
    [form]
  );

  const handleSubmit = useCallback(async () => {
    Keyboard.dismiss();

    const next: Record<FieldKey, string> = { ...EMPTY_ERRORS };
    let firstInvalid: FieldKey | null = null;
    (Object.keys(form) as FieldKey[]).forEach((k) => {
      const msg = validateField(k, form[k], { password: form.password });
      next[k] = msg;
      if (msg && !firstInvalid) firstInvalid = k;
    });
    setErrors(next);
    setTouched({
      username: true,
      email: true,
      password: true,
      confirmPassword: true,
      nickname: true,
      phone: true,
    });

    if (firstInvalid) {
      const order: FieldKey[] = [
        'username',
        'email',
        'password',
        'confirmPassword',
        'nickname',
        'phone',
      ];
      // focus firstInvalid 字段
      if (firstInvalid) {
        const focusMap: Record<string, React.RefObject<TextInput | null>> = {
          username: usernameRef,
          email: emailRef,
          password: passwordRef,
          confirmPassword: confirmRef,
          nickname: nicknameRef,
          phone: phoneRef,
        };
        const ref = focusMap[firstInvalid];
        if (ref?.current) {
          ref.current.focus();
        }
      }
      return;
    }

    setSubmitError('');
    const ok = await register({
      username: form.username.trim(),
      password: form.password,
      nickname: form.nickname.trim() || undefined,
    });

    if (ok) {
      alert.show(REGISTER_PAGE.successTitle, REGISTER_PAGE.successMsg, [
        { text: '取消', style: 'cancel' },
        { text: REGISTER_PAGE.goLogin, onPress: () => router.replace('/login') },
      ]);
    } else {
      const errMsg = useAuthStore.getState().error;
      setSubmitError(errMsg || REGISTER_PAGE.failedMsg);
    }
  }, [form, register, router]);

  const isDisabled =
    isLoading ||
    !agreed || // 任务规范：未勾选时注册按钮不可用
    !form.username.trim() ||
    !form.email.trim() ||
    !form.password ||
    !form.confirmPassword;

  // === 以下才是 return，全是 JSX，不再调用任何 hook ===
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <PageHeader
          title={PAGE_TITLE.Register}
          onBack={() => router.back()}
        />

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>✨</Text>
            </View>
            <Text style={styles.brandTitle}>{REGISTER_PAGE.title}</Text>
            <Text style={styles.brandSubtitle}>{REGISTER_PAGE.subtitle}</Text>
          </View>

          <View style={styles.card}>
            {/* 用户名 */}
            <Field
              icon="👤"
              placeholder={REGISTER_PAGE.placeholderUsername}
              value={form.username}
              onChangeText={(v) => setField('username', v)}
              onBlur={() => blurValidate('username')}
              onFocus={() => setFocused('username')}
              isFocused={focused === 'username'}
              isError={touched.username && !!errors.username}
              errorText={errors.username}
              autoComplete="username"
              maxLength={20}
              editable={!isLoading}
              inputRef={usernameRef}
              onSubmitNext={emailRef}
            />

            {/* 邮箱 */}
            <Field
              icon="✉️"
              placeholder={REGISTER_PAGE.placeholderEmail}
              value={form.email}
              onChangeText={(v) => setField('email', v)}
              onBlur={() => blurValidate('email')}
              onFocus={() => setFocused('email')}
              isFocused={focused === 'email'}
              isError={touched.email && !!errors.email}
              errorText={errors.email}
              autoComplete="email"
              keyboardType="email-address"
              maxLength={64}
              editable={!isLoading}
              inputRef={emailRef}
              onSubmitNext={passwordRef}
            />

            {/* 密码 + 强度 */}
            <Field
              icon="🔒"
              placeholder={REGISTER_PAGE.placeholderPassword}
              value={form.password}
              onChangeText={(v) => setField('password', v)}
              onBlur={() => blurValidate('password')}
              onFocus={() => setFocused('password')}
              isFocused={focused === 'password'}
              isError={touched.password && !!errors.password}
              errorText={errors.password}
              secure={!showPassword}
              autoComplete="password-new"
              maxLength={32}
              editable={!isLoading}
              inputRef={passwordRef}
              onSubmitNext={confirmRef}
              rightSlot={
                <Pressable
                  onPress={() => setShowPassword((s) => !s)}
                  hitSlop={10}
                  disabled={isLoading}
                >
                  <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
                </Pressable>
              }
            />
            {form.password ? (
              <View style={styles.strengthRow}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.strengthBar,
                        strength >= i && {
                          backgroundColor: strengthColors[strength],
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text
                  style={[
                    styles.strengthLabel,
                    { color: strengthColors[strength] },
                  ]}
                >
                  {STRENGTH_LABEL[strength]}
                </Text>
              </View>
            ) : null}

            {/* 确认密码 */}
            <Field
              icon="🔐"
              placeholder={REGISTER_PAGE.placeholderConfirm}
              value={form.confirmPassword}
              onChangeText={(v) => setField('confirmPassword', v)}
              onBlur={() => blurValidate('confirmPassword')}
              onFocus={() => setFocused('confirmPassword')}
              isFocused={focused === 'confirmPassword'}
              isError={touched.confirmPassword && !!errors.confirmPassword}
              errorText={errors.confirmPassword}
              secure={!showConfirm}
              autoComplete="password-new"
              maxLength={32}
              editable={!isLoading}
              inputRef={confirmRef}
              onSubmitNext={nicknameRef}
              rightSlot={
                <Pressable
                  onPress={() => setShowConfirm((s) => !s)}
                  hitSlop={10}
                  disabled={isLoading}
                >
                  <Text style={styles.eyeIcon}>{showConfirm ? '🙈' : '👁️'}</Text>
                </Pressable>
              }
            />

            {/* 昵称 */}
            <Field
              icon="😀"
              placeholder={REGISTER_PAGE.placeholderNickname}
              value={form.nickname}
              onChangeText={(v) => setField('nickname', v)}
              onBlur={() => blurValidate('nickname')}
              onFocus={() => setFocused('nickname')}
              isFocused={focused === 'nickname'}
              isError={touched.nickname && !!errors.nickname}
              errorText={errors.nickname}
              maxLength={20}
              editable={!isLoading}
              inputRef={nicknameRef}
              onSubmitNext={phoneRef}
            />

            {/* 手机号 */}
            <Field
              icon="📱"
              placeholder={REGISTER_PAGE.placeholderPhone}
              value={form.phone}
              onChangeText={(v) => setField('phone', v)}
              onBlur={() => blurValidate('phone')}
              onFocus={() => setFocused('phone')}
              isFocused={focused === 'phone'}
              isError={touched.phone && !!errors.phone}
              errorText={errors.phone}
              keyboardType="numeric"
              autoComplete="tel"
              maxLength={11}
              editable={!isLoading}
              inputRef={phoneRef}
            />

          {/* 任务规范：注册前必须勾选"同意用户协议和隐私协议" */}
          <TouchableOpacity
            style={styles.agreeRow}
            activeOpacity={0.7}
            onPress={() => setAgreed((v) => !v)}
            disabled={isLoading}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
          >
            <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
              {agreed ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={styles.agreeText}>
              我已阅读并同意
              <Text
                style={styles.agreeLink}
                onPress={(e) => {
                  // 阻止冒泡到外层 Toggle
                  e?.stopPropagation?.();
                  router.push('/agreement?type=user');
                }}
              >
                《用户协议》
              </Text>
              <Text
                style={styles.agreeLink}
                onPress={(e) => {
                  e?.stopPropagation?.();
                  router.push('/agreement?type=privacy');
                }}
              >
                《隐私协议》
              </Text>
            </Text>
          </TouchableOpacity>

          <Text
            style={[styles.submitError, !submitError && styles.submitErrorHidden]}
          >
            {submitError || 'placeholder'}
          </Text>

            <Button
              title={isLoading ? '注册中...' : BTN.Register}
              onPress={handleSubmit}
              disabled={isDisabled}
              loading={isLoading}
              block
              size="lg"
              style={{ marginTop: 6 }}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>{REGISTER_PAGE.noAccount}</Text>
              <TouchableOpacity
                onPress={() => router.replace('/login')}
                disabled={isLoading}
                hitSlop={6}
              >
                <Text style={styles.footerLink}>{REGISTER_PAGE.goLogin}</Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------- 通用字段组件（纯展示，无 hook） ----------
type FieldProps = {
  icon: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  isFocused: boolean;
  isError: boolean;
  errorText: string;
  secure?: boolean;
  autoComplete?: string;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  maxLength?: number;
  editable: boolean;
  inputRef: React.RefObject<TextInput | null>;
  onSubmitNext?: React.RefObject<TextInput | null>;
  rightSlot?: React.ReactNode;
};

function Field(props: FieldProps) {
  const styles = useStyles();
  const c = useSemanticColors();

  const {
    icon,
    placeholder,
    value,
    onChangeText,
    onFocus,
    onBlur,
    isFocused,
    isError,
    errorText,
    secure,
    autoComplete,
    keyboardType = 'default',
    maxLength,
    editable,
    inputRef,
    onSubmitNext,
    rightSlot,
  } = props;

  return (
    <View>
      <View
        style={[
          styles.field,
          isFocused && styles.fieldFocused,
          isError && styles.fieldError,
        ]}
      >
        <Text style={styles.fieldIcon}>{icon}</Text>
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={c.textTertiary}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          secureTextEntry={!!secure}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete as any}
          keyboardType={keyboardType as any}
          maxLength={maxLength}
          editable={editable}
          returnKeyType={onSubmitNext ? 'next' : 'done'}
          onSubmitEditing={() => {
            if (onSubmitNext?.current) onSubmitNext.current.focus();
            else Keyboard.dismiss();
          }}
        />
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
      {isError ? <Text style={styles.fieldErrorText}>{errorText}</Text> : null}
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.cardAlt,
  },
  kav: { flex: 1 },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
  },

  brand: { alignItems: 'center', marginBottom: 24 },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.tints.peach,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 3, blur: 8, color: c.warning, opacity: 0.2 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 10, color: c.warning, opacity: 0.2 }),
        elevation: 4,
      },
    }),
  },
  logoIcon: { fontSize: 32 },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 4,
  },
  brandSubtitle: {
    fontSize: 13,
    color: c.textSecondary,
  },

  card: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 20,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 5, blur: 15, color: c.textPrimary, opacity: 0.06 }) },
      default: {
        boxShadow: boxShadowOf({ y: 8, blur: 20, color: c.textPrimary, opacity: 0.06 }),
        elevation: 3,
      },
    }),
  },

  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 4,
  },
  fieldFocused: {
    backgroundColor: c.card,
    borderColor: c.info,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ blur: 0, color: c.info, opacity: 0.12 }) },
      default: {},
    }),
  },
  fieldError: {
    borderColor: c.danger,
    backgroundColor: c.tints.rose,
  },
  fieldIcon: { fontSize: 18, marginRight: 10 },
  input: {
    flex: 1,
    fontSize: 16,
    color: c.textPrimary,
    paddingVertical: 0,
  },
  rightSlot: { padding: 6, marginLeft: 4 },
  eyeIcon: { fontSize: 18 },

  fieldErrorText: {
    color: c.danger,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 4,
  },

  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 4,
  },
  strengthBars: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.segmentBg,
    maxWidth: 60,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 10,
    minWidth: 16,
    textAlign: 'right',
  },

  submitError: {
    color: c.danger,
    fontSize: 13,
    marginTop: 8,
    marginBottom: 4,
    minHeight: 18,
  },
  submitErrorHidden: { opacity: 0 },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerText: { fontSize: 14, color: c.textSecondary },
  footerLink: {
    fontSize: 14,
    color: c.warning,
    fontWeight: '600',
    marginLeft: 6,
  },

  legal: {
    marginTop: 20,
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'center',
  },

  // ===== 协议勾选（任务规范）=====
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxOn: {
    backgroundColor: c.info,
    borderColor: c.info,
  },
  checkmark: {
    color: c.textInverse,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  agreeText: {
    flex: 1,
    fontSize: 13,
    color: c.textPrimary,
    lineHeight: 20,
  },
  agreeLink: {
    color: c.warning,
    fontWeight: '600',
  },
});

const useStyles = createThemedStyles(makeStyles);
