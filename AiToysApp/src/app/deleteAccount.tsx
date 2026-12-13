
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { boxShadowOf } from '@/styles/shadow';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
type Step = 'confirm1' | 'confirm2' | 'confirm3' | 'done';

export default function DeleteAccountPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { user, deactivateAccount } = useAuthStore();

  const [step, setStep] = useState<Step>('confirm1');
  const [typed, setTyped] = useState('');
  const [pwd, setPwd] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBack = useCallback(() => {
    if (submitting) return;
    if (step === 'confirm3') {
      setStep('confirm2');
      setPwd('');
      return;
    }
    if (step === 'confirm2') {
      setStep('confirm1');
      setTyped('');
      return;
    }
    // confirm1 阶段：直接跳回「小智的家」Tab，避免误入老 /Settings 旧页
    try {
      router.dismiss?.();
    } catch {}
    try {
      router.replace('/(tabs)/profile');
    } catch (navErr) {
      console.warn('[DeleteAccountPage] router.replace failed:', navErr);
    }
  }, [step, submitting, router]);

  const handleConfirm2 = useCallback(() => {
    if (typed.trim() !== '确认注销') {
      toast.warning('请输入"确认注销"以继续');
      return;
    }
    setStep('confirm3');
  }, [typed]);

  const handleConfirm3 = useCallback(async () => {
    if (!pwd) {
      toast.warning('请输入登录密码');
      return;
    }
    if (!user) {
      toast.error('账户不存在或已注销');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      // 1. 用 login 接口校验密码
      try {
        const identity =
          user.username || user.email || user.phone || String(user.id);
        if (!identity) {
          toast.error('账户不存在或已注销');
          return;
        }
        const loginRes = await authApi.login({ username: identity, password: pwd } as any);
        if (!loginRes || (loginRes as any).success === false) {
          toast.error('密码错误，请重新输入');
          return;
        }
        try {
          await authApi.logout();
        } catch {}
      } catch (e: any) {
        // 详细打印到 console，方便排查
        console.warn('[DeleteAccountPage] login verify failed:', {
          status: e?.status,
          statusCode: e?.statusCode,
          message: e?.message,
          data: e?.data,
          responseData: e?.response?.data,
        });
        const msg = e?.message || e?.data?.message || e?.response?.data?.message || '';
        if (/账号|密码|credential|password|wrong|invalid/i.test(msg)) {
          toast.error('密码错误，请重新输入');
        } else if (/network|fetch|timeout|网络/i.test(msg)) {
          toast.error('网络连接失败，请检查网络后重试');
        } else if (e?.status === 404 || /not found|不存在/i.test(msg)) {
          toast.error('账户不存在或已注销');
        } else {
          toast.error('密码验证失败，请重试');
        }
        return;
      }

      // 2. 调用注销
      let ok = false;
      try {
        ok = await deactivateAccount();
      } catch (e: any) {
        console.warn('[DeleteAccountPage] deactivateAccount threw:', e);
        toast.error('注销过程出现异常，请重试');
        return;
      }

      if (ok) {
        try {
          await import('@react-native-async-storage/async-storage').then(
            (m) => m.default.setItem('@aitoys:deactivated', '1'),
          );
        } catch {}
        toast.success('账户已成功注销');
        setStep('done');
        setTimeout(() => {
          try {
            router.replace('/');
          } catch (navErr) {
            console.warn('[DeleteAccountPage] router.replace failed:', navErr);
          }
        }, 1200);
      } else {
        const errMsg = useAuthStore.getState().error || '';
        if (/网络|network|fetch/i.test(errMsg)) {
          toast.error('网络连接失败，请检查网络后重试');
        } else if (/已注销|不存在|not.?found/i.test(errMsg)) {
          toast.error('账户不存在或已注销');
        } else {
          toast.error('注销失败，请稍后重试');
        }
      }
    } catch (e: any) {
      console.warn('[DeleteAccountPage] unhandled error:', e);
      toast.error('注销过程出现异常，请稍后再试');
    } finally {
      setSubmitting(false);
    }
  }, [pwd, user, submitting, deactivateAccount, router]);

  const renderStep = () => {
    switch (step) {
      case 'confirm1':
        return (
          <View style={styles.card}>
            <Text style={styles.emoji}>⚠️</Text>
            <Text style={styles.title}>确认注销账号？</Text>
            <Text style={styles.desc}>
              注销后，所有数据将被永久删除，无法恢复。
              {'\n\n'}
              包括：儿童档案、聊天记录、习惯记录、积分、勋章、绑定设备等。
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={handleBack}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnDanger]}
                onPress={() => setStep('confirm2')}
                activeOpacity={0.7}
              >
                <Text style={styles.btnDangerText}>继续</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'confirm2':
        return (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.card}
          >
            <Text style={styles.emoji}>📝</Text>
            <Text style={styles.title}>请输入"确认注销"</Text>
            <Text style={styles.desc}>
              请手动输入"确认注销"四个字以继续，此操作不可撤销
            </Text>
            <TextInput
              style={styles.input}
              value={typed}
              onChangeText={setTyped}
              placeholder='请输入"确认注销"'
              placeholderTextColor={c.textTertiary}
              autoFocus
              maxLength={4}
            />
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={handleBack}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>返回</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnDanger]}
                onPress={handleConfirm2}
                activeOpacity={0.7}
              >
                <Text style={styles.btnDangerText}>下一步</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        );
      case 'confirm3':
        return (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.card}
          >
            <Text style={styles.emoji}>🔒</Text>
            <Text style={styles.title}>请输入登录密码</Text>
            <Text style={styles.desc}>
              请输入当前账号的登录密码以完成注销
            </Text>
            <TextInput
              style={styles.input}
              value={pwd}
              onChangeText={setPwd}
              placeholder="请输入登录密码"
              placeholderTextColor={c.textTertiary}
              secureTextEntry
              autoFocus
            />
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={handleBack}
                activeOpacity={0.7}
                disabled={submitting}
              >
                <Text style={styles.btnCancelText}>返回</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.btnDanger,
                  submitting && styles.btnDisabled,
                ]}
                onPress={handleConfirm3}
                activeOpacity={0.7}
                disabled={submitting}
              >
                <Text style={styles.btnDangerText}>
                  {submitting ? '注销中…' : '确认注销'}
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        );
      case 'done':
        return (
          <View style={styles.card}>
            <Text style={styles.emoji}>✅</Text>
            <Text style={styles.title}>账户已注销</Text>
            <Text style={styles.desc}>正在返回登录页...</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={c.tints.rose} />
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleBack}
          activeOpacity={0.7}
          disabled={submitting}
        >
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>注销账号</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.stepHint}>
          步骤 {step === 'confirm1' ? '1' : step === 'confirm2' ? '2' : step === 'confirm3' ? '3' : '4'} / 3
        </Text>
        {renderStep()}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: c.tints.pink,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: c.card,
    borderBottomWidth: 0.5,
    borderBottomColor: c.border,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 24,
    color: c.brand,
    fontWeight: '600',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  stepHint: {
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'center',
    marginBottom: 16,
  },
  card: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 24,
    boxShadow: boxShadowOf({ y: 4, blur: 12, color: c.textPrimary, opacity: 0.08 }),
    elevation: 4,
  },
  emoji: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  desc: {
    fontSize: 14,
    color: c.textSecondary,
    lineHeight: 22,
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    color: c.textPrimary,
    backgroundColor: c.cardAlt,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: c.cardAlt,
  },
  btnCancelText: {
    color: c.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  btnDanger: {
    backgroundColor: c.danger,
  },
  btnDangerText: {
    color: c.textInverse,
    fontSize: 15,
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});

const useStyles = createThemedStyles(makeStyles);
