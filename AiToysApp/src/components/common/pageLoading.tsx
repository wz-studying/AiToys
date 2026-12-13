
import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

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
  const styles = useStyles();
  const c = useSemanticColors();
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
          <ActivityIndicator size="large" color={c.brand} />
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

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: c.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    minWidth: 160,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: c.card,
    alignItems: 'center',
    ...shadow.medium,
  },
  text: {
    fontSize: fontSize.sm,
    color: c.textPrimary,
    marginTop: spacing.sm,
    fontWeight: fontWeight.medium,
  },
  cancelBtn: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.button,
    backgroundColor: c.cardAlt,
  },
  cancelText: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    fontWeight: fontWeight.medium,
  },
});

const useStyles = createThemedStyles(makeStyles);
