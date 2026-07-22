/**
 * 注册页
 *  - 用户名 / 邮箱 / 密码 / 确认密码 必填，昵称 / 手机号 选填
 *  - 失焦实时校验 + 表单下方内联错误提示
 *  - 密码强度弱/中/强 指示
 *  - 成功后弹窗"去登录"再跳转，避免直接清掉输入
 */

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
  ActivityIndicator,
  ScrollView,
  Keyboard,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, alert } from '@/store';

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
      if (!value.trim()) return '请输入用户名';
      if (!USERNAME_RE.test(value.trim()))
        return '4-20位字母或数字，不含特殊字符';
      return '';
    case 'email':
      if (!value.trim()) return '请输入邮箱地址';
      if (!EMAIL_RE.test(value.trim())) return '邮箱格式不正确';
      return '';
    case 'password':
      if (!value) return '请输入密码';
      if (value.length < 6) return '密码至少 6 位';
      return '';
    case 'confirmPassword': {
      if (!value) return '请再次输入密码';
      if (value !== all.password) return '两次输入的密码不一致';
      return '';
    }
    case 'nickname':
      if (value.length > 20) return '昵称最多 20 个字符';
      return '';
    case 'phone':
      if (value && !PHONE_RE.test(value)) return '请输入正确的手机号';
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
const STRENGTH_COLOR = ['#E5E7EB', '#FF3B30', '#FF9500', '#34C759'];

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
      const target = order.indexOf(firstInvalid);
      const focusMap: Record<FieldKey, React.RefObject<TextInput>> = {
        username: usernameRef,
        email: emailRef,
        password: passwordRef,
        confirmPassword: confirmRef,
        nickname: nicknameRef,
        phone: phoneRef,
      };
      focusMap[firstInvalid]?.current?.focus();
      return;
    }

    setSubmitError('');
    const ok = await register({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      nickname: form.nickname.trim() || undefined,
      phone: form.phone.trim() || undefined,
    });

    if (ok) {
      alert.alert('注册成功', '请登录您的新账号', [
        { text: '取消', style: 'cancel' },
        { text: '去登录', onPress: () => router.replace('/Login') },
      ]);
    } else {
      const errMsg = useAuthStore.getState().error;
      setSubmitError(errMsg || '注册失败，请稍后重试');
    }
  }, [form, register, router]);

  const isDisabled =
    isLoading ||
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
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={10}
            disabled={isLoading}
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>注册新账号</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>✨</Text>
            </View>
            <Text style={styles.brandTitle}>创建家长账号</Text>
            <Text style={styles.brandSubtitle}>几秒钟，开启智能陪伴之旅</Text>
          </View>

          <View style={styles.card}>
            {/* 用户名 */}
            <Field
              icon="👤"
              placeholder="请设置用户名（4-20位字母或数字）"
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
              placeholder="请输入邮箱地址"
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
              placeholder="请设置密码（至少6位）"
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
                          backgroundColor: STRENGTH_COLOR[strength],
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text
                  style={[
                    styles.strengthLabel,
                    { color: STRENGTH_COLOR[strength] },
                  ]}
                >
                  {STRENGTH_LABEL[strength]}
                </Text>
              </View>
            ) : null}

            {/* 确认密码 */}
            <Field
              icon="🔐"
              placeholder="请再次输入密码"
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
              placeholder="请输入昵称（选填）"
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
              placeholder="请输入手机号（选填）"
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

            <Text
              style={[styles.submitError, !submitError && styles.submitErrorHidden]}
            >
              {submitError || 'placeholder'}
            </Text>

            <TouchableOpacity
              style={[styles.submitBtn, isDisabled && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isDisabled}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.submitBtnText}>注册中...</Text>
                </View>
              ) : (
                <Text style={styles.submitBtnText}>注册</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>已有账号？</Text>
              <TouchableOpacity
                onPress={() => router.replace('/Login')}
                disabled={isLoading}
                hitSlop={6}
              >
                <Text style={styles.footerLink}>去登录</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.legal}>
            注册即代表同意《用户协议》和《隐私政策》
          </Text>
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
  inputRef: React.RefObject<TextInput>;
  onSubmitNext?: React.RefObject<TextInput>;
  rightSlot?: React.ReactNode;
};

function Field(props: FieldProps) {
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
          placeholderTextColor="#9AA3B2"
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F4F7',
  },
  kav: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F2F4F7',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  backArrow: {
    fontSize: 22,
    color: '#0F172A',
    lineHeight: 24,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#0F172A',
  },
  headerPlaceholder: { width: 36 },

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
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...Platform.select({
      web: { boxShadow: '0 6px 16px rgba(255, 149, 0, 0.2)' },
      default: {
        shadowColor: '#FF9500',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 4,
      },
    }),
  },
  logoIcon: { fontSize: 32 },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    ...Platform.select({
      web: { boxShadow: '0 10px 30px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 20,
        elevation: 3,
      },
    }),
  },

  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 4,
  },
  fieldFocused: {
    backgroundColor: '#fff',
    borderColor: '#007AFF',
    ...Platform.select({
      web: { boxShadow: '0 0 0 3px rgba(0,122,255,0.12)' },
      default: {},
    }),
  },
  fieldError: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  fieldIcon: { fontSize: 18, marginRight: 10 },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    paddingVertical: 0,
  },
  rightSlot: { padding: 6, marginLeft: 4 },
  eyeIcon: { fontSize: 18 },

  fieldErrorText: {
    color: '#FF3B30',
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
    backgroundColor: '#E5E7EB',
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
    color: '#FF3B30',
    fontSize: 13,
    marginTop: 8,
    marginBottom: 4,
    minHeight: 18,
  },
  submitErrorHidden: { opacity: 0 },

  submitBtn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: '#FF9500',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    ...Platform.select({
      web: { boxShadow: '0 6px 16px rgba(255, 149, 0, 0.35)' },
      default: {
        shadowColor: '#FF9500',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  submitBtnDisabled: {
    backgroundColor: '#FFD8A8',
    ...Platform.select({
      web: { boxShadow: 'none' },
      default: { elevation: 0 },
    }),
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 2,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerText: { fontSize: 14, color: '#6B7280' },
  footerLink: {
    fontSize: 14,
    color: '#FF9500',
    fontWeight: '600',
    marginLeft: 6,
  },

  legal: {
    marginTop: 20,
    fontSize: 12,
    color: '#9AA3B2',
    textAlign: 'center',
  },
});