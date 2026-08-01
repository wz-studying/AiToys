/**
 * 注销账户组件（三重确认）
 *
 * 流程：
 *  1. 第一重：弹窗告知风险，用户点"继续"
 *  2. 第二重：要求输入固定文本"确认注销"
 *  3. 第三重：要求输入登录密码
 *     - 密码前端复用 /users/login 校验（不通过则提示"密码错误，请重新输入"）
 *     - 通过后调用 authApi.deactivateAccount(userId, password)
 *  4. 成功后：
 *     - 清除 token 与本地用户信息（authApi.logout）
 *     - 重置 useAuthStore
 *     - 跳转到 /Login
 *  5. 失败：分情况提示（密码错误 / 网络 / 服务器 / 已注销）
 *
 * 适用位置：
 *   - 小智的家 → 账号与安全 → 底部"注销账户"
 *   - 设置 → 账号与安全 → 注销账号
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { palette } from '@/styles/designTokens';

type Step = 'idle' | 'confirm1' | 'confirm2' | 'confirm3';

export type DeleteAccountProps = {
  /** 入口按钮标题，默认"注销账户" */
  buttonTitle?: string;
  /** 是否带描述（true 用作卡片样式，false 用作紧凑行） */
  variant?: 'card' | 'row';
};

export function DeleteAccount({
  buttonTitle = '注销账户',
  variant = 'card',
}: DeleteAccountProps) {
  const router = useRouter();
  const { user, deactivateAccount } = useAuthStore();

  const [step, setStep] = useState<Step>('idle');
  const [typed, setTyped] = useState('');
  const [pwd, setPwd] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = useCallback(() => {
    setStep('idle');
    setTyped('');
    setPwd('');
  }, []);

  const handleStart = useCallback(() => setStep('confirm1'), []);
  const handleConfirm1 = useCallback(() => setStep('confirm2'), []);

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

    setSubmitting(true);
    try {
      // 1. 前端用 login 接口校验密码（不真正登录，只验密）
      //    登录成功后立即清掉 token，避免脏数据
      try {
        const identity =
          user.username || user.email || user.phone || String(user.id);
        if (!identity) {
          toast.error('账户不存在或已注销');
          return;
        }
        const loginResp = await authApi.login({
          username: identity,
          password: pwd,
        });
        if (!loginResp?.token) {
          toast.error('密码错误，请重新输入');
          return;
        }
        // 校验用登录：立刻清掉临时 token，回到原始账户态
        try {
          await authApi.logout();
        } catch {
          // 即使 logout 失败也继续往下走（注销动作会再次清）
        }
      } catch (e: any) {
        const msg = e?.message || '';
        if (/账号|密码|credential|password|wrong/i.test(msg)) {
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

      // 2. 通过校验 → 执行注销（store 内调用 authApi.deactivateAccount + logout + 重置 store）
      const ok = await deactivateAccount();
      if (ok) {
        // 写入标志位，LoginPage 读取并显示"账户已注销"提示
        try {
          await import('@react-native-async-storage/async-storage').then(
            (m) => m.default.setItem('@aitoys:deactivated', '1'),
          );
        } catch {}
        toast.success('账户已成功注销');
        reset();
        setTimeout(() => {
          router.replace('/');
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
    } finally {
      setSubmitting(false);
    }
  }, [pwd, user, deactivateAccount, reset, router]);

  const buttonStyle =
    variant === 'card' ? styles.cardBtn : styles.rowBtn;
  const buttonTextStyle =
    variant === 'card' ? styles.cardBtnText : styles.rowBtnText;

  return (
    <View>
      <TouchableOpacity
        style={buttonStyle}
        onPress={handleStart}
        activeOpacity={0.85}
        disabled={submitting}
        accessibilityRole="button"
      >
        <Text style={buttonTextStyle}>{buttonTitle}</Text>
      </TouchableOpacity>

      {/* 第一重：风险告知弹窗 */}
      <Modal
        visible={step === 'confirm1'}
        transparent
        animationType="fade"
        onRequestClose={reset}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={reset}
        >
          <View style={styles.content}>
            <Text style={styles.title}>⚠️ 确认注销账号？</Text>
            <Text style={styles.desc}>
              注销后，所有数据将被永久删除，无法恢复。
              {'\n\n'}
              包括：儿童档案、聊天记录、习惯记录、积分、勋章、绑定设备等。
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={reset}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnDanger]}
                onPress={handleConfirm1}
                activeOpacity={0.7}
              >
                <Text style={styles.btnDangerText}>继续</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 第二重：输入"确认注销" */}
      <Modal
        visible={step === 'confirm2'}
        transparent
        animationType="fade"
        onRequestClose={reset}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.overlay}
        >
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={reset}
          />
          <View style={styles.content}>
            <Text style={styles.title}>请输入"确认注销"</Text>
            <Text style={styles.desc}>
              请手动输入"确认注销"四个字以继续，此操作不可撤销
            </Text>
            <TextInput
              style={styles.input}
              value={typed}
              onChangeText={setTyped}
              placeholder='请输入"确认注销"'
              placeholderTextColor="#9AA3B2"
              autoFocus
              maxLength={4}
            />
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={reset}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnDanger]}
                onPress={handleConfirm2}
                activeOpacity={0.7}
              >
                <Text style={styles.btnDangerText}>下一步</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 第三重：输入密码 */}
      <Modal
        visible={step === 'confirm3'}
        transparent
        animationType="fade"
        onRequestClose={reset}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.overlay}
        >
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={reset}
          />
          <View style={styles.content}>
            <Text style={styles.title}>请输入登录密码</Text>
            <Text style={styles.desc}>
              请输入当前账号的登录密码以完成注销
            </Text>
            <TextInput
              style={styles.input}
              value={pwd}
              onChangeText={setPwd}
              placeholder="请输入登录密码"
              placeholderTextColor="#9AA3B2"
              secureTextEntry
              autoFocus
            />
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel]}
                onPress={reset}
                activeOpacity={0.7}
                disabled={submitting}
              >
                <Text style={styles.btnCancelText}>取消</Text>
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
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  /* 入口按钮两种形态 */
  cardBtn: {
    marginTop: 12,
    backgroundColor: palette.danger ?? '#FF3B30',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cardBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  rowBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  rowBtnText: {
    color: palette.danger ?? '#FF3B30',
    fontSize: 14,
    fontWeight: '500',
  },

  /* 弹窗通用 */
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 22,
    ...Platform.select({
      web: { boxShadow: '0 12px 36px rgba(0,0,0,0.18)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 18,
        elevation: 8,
      },
    }),
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
    marginBottom: 18,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
    marginBottom: 18,
    textAlign: 'center',
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: '#F1F5F9',
  },
  btnCancelText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  btnDanger: {
    backgroundColor: '#FF3B30',
  },
  btnDangerText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});