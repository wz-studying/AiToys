/**
 * 注销账号入口（设置页 / 个人中心复用）
 *
 * 重要：从原来的"Modal 嵌套"改为"独立全屏页面跳转"，绕开
 *   react-native-web 0.21 + React 19 上 Modal + TextInput 的整树 unmount 闪退。
 * 真正的注销流程在 src/app/DeleteAccount.tsx。
 */

import React from 'react';
import {
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';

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

  const buttonStyle = variant === 'card' ? styles.cardBtn : styles.rowBtn;
  const buttonTextStyle =
    variant === 'card' ? styles.cardBtnText : styles.rowBtnText;

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={() => {
        try {
          router.push('/DeleteAccount');
        } catch (e) {
          // 兜底：跳转失败不抛错，避免 RN 闪退
          // eslint-disable-next-line no-console
          console.warn('[DeleteAccount] navigate failed:', e);
        }
      }}
      activeOpacity={0.85}
      accessibilityRole="button"
    >
      <Text style={buttonTextStyle}>{buttonTitle}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardBtn: {
    marginTop: 12,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  rowBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBtnText: {
    color: '#FF3B30',
    fontSize: 15,
    fontWeight: '500',
  },
});