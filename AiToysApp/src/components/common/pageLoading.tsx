/**
 * 全局 Loading 遮罩（页面级）
 *
 * 用法：
 *   <PageLoading visible={switching} text="切换中..." />
 *
 *  - 半透明遮罩
 *  - 居中 Spinner + 提示文案
 *  - 提供可选「取消」按钮
 *  - 10s 未响应自动显示"请求超时"
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

interface Props {
  visible: boolean;
  text?: string;
  onCancel?: () => void;
  cancelText?: string;
  timeoutMs?: number;
  onTimeout?: () => void;
}

export function PageLoading({
  visible,
  text = '加载中...',
  onCancel,
  cancelText = '取消',
  timeoutMs = 10000,
  onTimeout,
}: Props) {
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) {
      setTimedOut(false);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    setTimedOut(false);
    timerRef.current = setTimeout(() => {
      setTimedOut(true);
      onTimeout?.();
    }, timeoutMs);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [visible, timeoutMs, onTimeout]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.mask}>
        <View style={styles.card}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={styles.text}>
            {timedOut ? '请求超时，请稍后重试' : text}
          </Text>
          {onCancel ? (
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>{cancelText}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    minWidth: 160,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: palette.bg.card,
    alignItems: 'center',
    ...shadow.medium,
  },
  text: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    marginTop: spacing.sm,
    fontWeight: fontWeight.medium,
  },
  cancelBtn: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.button,
    backgroundColor: palette.bg.subtle,
  },
  cancelText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
});
