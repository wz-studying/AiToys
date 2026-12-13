
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Keyboard, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/store';
import { MSG, BTN, PAGE_TITLE, LOGIN_PAGE } from '@/constants/messages';
import { Button, Card } from '@/components/common';

import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

const REMEMBER_KEY = 'login.rememberedAccount';

type FieldKey = 'account' | 'password';

export default function LoginPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { login, isLoading } = useAuthStore();

  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState<FieldKey | null>(null);
  // 任务规范：登录页读取"已注销"标志 → 顶部显示 Banner
  const [showDeactivatedBanner, setShowDeactivatedBanner] = useState(false);

  const passwordRef = useRef<TextInput>(null);

  // 进入页面：读取"记住的账号" + "已注销"标志
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(REMEMBER_KEY),
      AsyncStorage.getItem('@aitoys:deactivated'),
    ])
      .then(([remembered, deactivated]) => {
        if (remembered) {
          setAccount(remembered);
          setRememberMe(true);
        }
        if (deactivated === '1') {
          setShowDeactivatedBanner(true);
          // 显示一次后清掉标志，下次进入不再提示
          AsyncStorage.removeItem('@aitoys:deactivated').catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const validate = (): string => {
    const acc = account.trim();
    if (!acc) return MSG.LoginAccountRequired;
    if (!password) return MSG.LoginPasswordRequired;
    if (password.length < 6) return MSG.LoginPasswordMinLength;
    return '';
  };

  const handleLogin = useCallback(async () => {
    Keyboard.dismiss();
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    setError('');

    const ok = await login(account.trim(), password);
    if (ok) {
      // 记住我：仅写账号，不写密码
      try {
        if (rememberMe) {
          await AsyncStorage.setItem(REMEMBER_KEY, account.trim());
        } else {
          await AsyncStorage.removeItem(REMEMBER_KEY);
        }
      } catch {}
      router.replace('/(tabs)');
    } else {
      setError(MSG.WrongCredential);
    }
  }, [account, password, rememberMe, login, router]);

  const onAccountChange = (v: string) => {
    setAccount(v);
    if (error) setError('');
  };
  const onPasswordChange = (v: string) => {
    setPassword(v);
    if (error) setError('');
  };

  const isLoginDisabled = isLoading || !account.trim() || !password;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
<ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 任务规范：注销成功后跳转登录页 → 顶部显示提示 Banner */}
        {showDeactivatedBanner ? (
          <View style={styles.deactivatedBanner}>
            <Text style={styles.deactivatedBannerText}>
              ℹ️ 您的账户已注销，所有数据已清除
            </Text>
          </View>
        ) : null}

        {/* Logo 区 */}
          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>🤖</Text>
            </View>
            <Text style={styles.appName}>AI智能陪伴玩具</Text>
            <Text style={styles.slogan}>智能陪伴 · 健康成长</Text>
          </View>

          {/* 卡片 */}
          <Card variant="large" padding="lg" style={styles.card}>
            <Text style={styles.cardTitle}>{PAGE_TITLE.Login}</Text>
            <Text style={styles.cardSubtitle}>{LOGIN_PAGE.subtitle}</Text>

            {/* 账号 */}
            <View
              style={[
                styles.field,
                focused === 'account' && styles.fieldFocused,
                !!error && !account && styles.fieldError,
              ]}
            >
              <Text style={styles.fieldIcon}>👤</Text>
              <TextInput
                style={styles.input}
                placeholder={LOGIN_PAGE.placeholderAccount}
                placeholderTextColor={c.textTertiary}
                value={account}
                onChangeText={onAccountChange}
                onFocus={() => setFocused('account')}
                onBlur={() => setFocused(null)}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                editable={!isLoading}
              />
            </View>

            {/* 密码 */}
            <View
              style={[
                styles.field,
                focused === 'password' && styles.fieldFocused,
                !!error && !password && styles.fieldError,
              ]}
            >
              <Text style={styles.fieldIcon}>🔒</Text>
              <TextInput
                ref={passwordRef}
                style={styles.input}
                placeholder={LOGIN_PAGE.placeholderPassword}
                placeholderTextColor={c.textTertiary}
                value={password}
                onChangeText={onPasswordChange}
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused(null)}
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                editable={!isLoading}
              />
              <Pressable
                onPress={() => setShowPassword((s) => !s)}
                hitSlop={10}
                style={styles.eyeBtn}
                disabled={isLoading}
              >
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </Pressable>
            </View>

            {/* 记住我 / 忘记密码 */}
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setRememberMe((v) => !v)}
                activeOpacity={0.7}
                disabled={isLoading}
              >
                <View
                  style={[styles.checkbox, rememberMe && styles.checkboxOn]}
                >
                  {rememberMe ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <Text style={styles.checkLabel}>{LOGIN_PAGE.rememberMe}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/resetPassword')}
                disabled={isLoading}
              >
                <Text style={styles.forgotText}>{LOGIN_PAGE.forgetPassword}</Text>
              </TouchableOpacity>
            </View>

            {/* 错误提示 */}
            <Text style={[styles.errorText, !error && styles.errorTextHidden]}>
              {error || 'placeholder'}
            </Text>

            {/* 登录按钮 */}
            <Button
              title={isLoading ? '登录中...' : BTN.Login}
              onPress={handleLogin}
              disabled={isLoginDisabled}
              block
              loading={isLoading}
              size="lg"
              style={{ marginTop: 6 }}
            />

            {/* 注册引导 */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>{LOGIN_PAGE.noAccount}</Text>
              <TouchableOpacity
                onPress={() => router.push('/register')}
                disabled={isLoading}
                hitSlop={6}
              >
                <Text style={styles.registerLink}>{BTN.Register}</Text>
              </TouchableOpacity>
            </View>
          </Card>

          <View style={styles.legalRow}>
            <Text style={styles.legal}>
              登录即代表同意
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/agreement?type=user')}
              hitSlop={6}
              disabled={isLoading}
            >
              <Text style={styles.legalLink}>《用户协议》</Text>
            </TouchableOpacity>
            <Text style={styles.legal}>和</Text>
            <TouchableOpacity
              onPress={() => router.push('/agreement?type=privacy')}
              hitSlop={6}
              disabled={isLoading}
            >
              <Text style={styles.legalLink}>《隐私政策》</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
    paddingTop: 48,
    paddingBottom: 32,
  },

  brand: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: c.tints.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 3, blur: 10, color: c.info, opacity: 0.18 }) },
      default: {
        boxShadow: boxShadowOf({ y: 6, blur: 12, color: c.info, opacity: 0.2 }),
        elevation: 6,
      },
    }),
  },
  logoIcon: { fontSize: 38 },
  appName: {
    fontSize: 22,
    fontWeight: '700',
    color: c.textPrimary,
    letterSpacing: 1,
    marginBottom: 6,
  },
  slogan: {
    fontSize: 13,
    color: c.textSecondary,
    letterSpacing: 0.5,
  },

  card: {},
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: c.textSecondary,
    marginBottom: 20,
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
    marginBottom: 14,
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
  eyeBtn: { padding: 6 },
  eyeIcon: { fontSize: 18 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  checkLabel: {
    fontSize: 14,
    color: c.textPrimary,
  },
  forgotText: {
    fontSize: 14,
    color: c.info,
    fontWeight: '500',
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    marginBottom: 6,
    minHeight: 18,
  },
  errorTextHidden: {
    opacity: 0,
  },

  legal: {
    marginTop: 24,
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'center',
  },
  legalRow: {
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  legalLink: {
    fontSize: 12,
    color: c.info,
    fontWeight: '500',
  },

  // ===== 注销成功 Banner（任务规范）=====
  deactivatedBanner: {
    backgroundColor: c.tints.sky,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  deactivatedBannerText: {
    fontSize: 13,
    color: c.infoText,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 14,
    color: c.textSecondary,
  },
  registerLink: {
    fontSize: 14,
    color: c.info,
    fontWeight: '600',
    marginLeft: 6,
  },
});

const useStyles = createThemedStyles(makeStyles);
