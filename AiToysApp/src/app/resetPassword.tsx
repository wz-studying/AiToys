/**
 * 重置密码页
 * - 输入邮箱，发送重置密码链接
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Keyboard, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card } from '@/components/common';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
export default function ResetPasswordPage() {
  const styles = useStyles();
  const c = useSemanticColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (value: string): boolean => {
    const trimmed = value.trim();
    if (!trimmed) {
      setError('请输入邮箱地址');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError('请输入有效的邮箱地址');
      return false;
    }
    setError('');
    return true;
  };

  const handleSend = async () => {
    Keyboard.dismiss();
    if (!validateEmail(email)) return;

    setLoading(true);
    try {

      Alert.alert(
        '发送成功',
        `重置密码链接已发送到 ${email.trim()}`,
        [{ text: '确定', onPress: () => router.back() }]
      );
    } catch (err: any) {
      setError(err.message || '发送失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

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
          {/* 顶部返回按钮 */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backIcon}>‹</Text>
            <Text style={styles.backText}>返回登录</Text>
          </TouchableOpacity>

          {/* 页面标题 */}
          <Text style={styles.title}>重置密码</Text>
          <Text style={styles.subtitle}>请输入您注册时使用的邮箱</Text>

          {/* 邮箱输入框 */}
          <Card variant="large" padding="lg" style={styles.card}>
            <View
              style={[
                styles.field,
                !!error && !email.trim() && styles.fieldError,
              ]}
            >
              <Text style={styles.fieldIcon}>✉️</Text>
              <TextInput
                style={styles.input}
                placeholder="输入注册邮箱"
                placeholderTextColor={c.textTertiary}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  if (error) setError('');
                }}
                onBlur={() => validateEmail(email)}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="send"
                onSubmitEditing={handleSend}
                editable={!loading}
              />
            </View>

            {/* 错误提示 */}
            <Text style={[styles.errorText, !error && styles.errorTextHidden]}>
              {error || '占位'}
            </Text>

            {/* 发送按钮 */}
            <Button
              title={loading ? '发送中...' : '发送'}
              onPress={handleSend}
              disabled={loading || !email.trim()}
              loading={loading}
              block
              size="lg"
              style={{ marginTop: 8 }}
            />

            {/* 底部提示 */}
            <View style={styles.hint}>
              <Text style={styles.hintIcon}>💡</Text>
              <Text style={styles.hintText}>
                我们将向您的邮箱发送重置密码链接
              </Text>
            </View>
          </Card>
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
    paddingTop: 20,
    paddingBottom: 32,
  },

  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  backIcon: {
    fontSize: 28,
    color: c.info,
    fontWeight: '300',
    marginRight: 2,
    lineHeight: 28,
  },
  backText: {
    fontSize: 16,
    color: c.info,
    fontWeight: '500',
  },

  title: {
    fontSize: 26,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: c.textSecondary,
    marginBottom: 28,
  },

  card: {},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    height: 52,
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
  errorText: {
    color: c.danger,
    fontSize: 13,
    marginTop: 8,
    minHeight: 18,
  },
  errorTextHidden: {
    opacity: 0,
  },

  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.infoTint,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 20,
  },
  hintIcon: { fontSize: 16, marginRight: 8 },
  hintText: {
    flex: 1,
    fontSize: 13,
    color: c.info,
    lineHeight: 18,
  },
});

const useStyles = createThemedStyles(makeStyles);
