/**
 * 登录页
 * - 用户名 / 邮箱 + 密码登录
 * - 表单下方内联错误提示
 * - "记住我" 仅本地存储用户名，密码永远不存
 * - 密码框按回车直接登录
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore, alert } from '@/store';
import { MSG, BTN, PAGE_TITLE, LOGIN_PAGE } from '@/constants/messages';
import { Button, Card } from '@/components/ui';
import { palette, spacing } from '@/styles/designTokens';

const REMEMBER_KEY = 'login.rememberedAccount';

type FieldKey = 'account' | 'password';

export default function LoginPage() {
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
      router.replace('/(tabs)' as any);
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
                placeholderTextColor="#9AA3B2"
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
                placeholderTextColor="#9AA3B2"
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
                onPress={() => router.push('/resetPassword' as any)}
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
                onPress={() => router.push('/register' as any)}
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
              onPress={() => router.push('/agreement?type=user' as any)}
              hitSlop={6}
              disabled={isLoading}
            >
              <Text style={styles.legalLink}>《用户协议》</Text>
            </TouchableOpacity>
            <Text style={styles.legal}>和</Text>
            <TouchableOpacity
              onPress={() => router.push('/agreement?type=privacy' as any)}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F4F7',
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
    backgroundColor: '#E8F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: '0 6px 20px rgba(0,122,255,0.18)' },
      default: {
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
      },
    }),
  },
  logoIcon: { fontSize: 38 },
  appName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: 1,
    marginBottom: 6,
  },
  slogan: {
    fontSize: 13,
    color: '#6B7280',
    letterSpacing: 0.5,
  },

  card: {},
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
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
    marginBottom: 14,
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
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxOn: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  checkmark: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  checkLabel: {
    fontSize: 14,
    color: '#475569',
  },
  forgotText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  errorText: {
    color: '#FF3B30',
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
    color: '#9AA3B2',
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
    color: '#007AFF',
    fontWeight: '500',
  },

  // ===== 注销成功 Banner（任务规范）=====
  deactivatedBanner: {
    backgroundColor: '#E0F2FE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#7DD3FC',
  },
  deactivatedBannerText: {
    fontSize: 13,
    color: '#0369A1',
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
    color: '#6B7280',
  },
  registerLink: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
    marginLeft: 6,
  },
});
