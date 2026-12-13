import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { useSyncStore } from '@/store/useSyncStore';
import { spacing, fontSize, fontWeight, radius } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
import { PressableScale } from './pressableScale';

export function SyncBanner() {
  const styles = useStyles();
  const c = useSemanticColors();
  const status = useSyncStore((s) => s.status);
  const isRefreshing = useSyncStore((s) => s.isRefreshing);
  const error = useSyncStore((s) => s.error);
  const slideAnim = useRef(new Animated.Value(-60)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const lastShownAt = useRef(0);

  const visible = isRefreshing || status === 'syncing' || status === 'failed' || status === 'offline';

  // 显隐动画
  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : -60,
      duration: 240,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    if (visible) lastShownAt.current = Date.now();
  }, [visible, slideAnim]);

  // syncing 时旋转
  useEffect(() => {
    if (status === 'syncing' || isRefreshing) {
      const loop = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        }),
      );
      loop.start();
      return () => loop.stop();
    }
    rotateAnim.setValue(0);
  }, [status, isRefreshing, rotateAnim]);

  if (!visible) return null;

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const config = (() => {
    switch (status) {
      case 'syncing':
        return {
          bg: c.brand,
          icon: (
            <Animated.Text style={[styles.icon, { transform: [{ rotate: rotation }] }]}>⟳</Animated.Text>
          ),
          text: '正在同步…',
        };
      case 'failed':
        return {
          bg: c.danger,
          icon: <Text style={styles.icon}>⚠</Text>,
          text: error || '同步失败',
        };
      case 'offline':
        return {
          bg: c.textTertiary,
          icon: <Text style={styles.icon}>📡</Text>,
          text: '离线状态，显示缓存数据',
        };
      default:
        return {
          bg: c.success,
          icon: <Text style={styles.icon}>✓</Text>,
          text: '同步完成',
        };
    }
  })();

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: config.bg,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.content}>
        {config.icon}
        <Text style={styles.text}>{config.text}</Text>
        {status === 'failed' ? (
          <PressableScale
            scaleTo={0.92}
            haptic="light"
            onPress={() => useSyncStore.getState().refreshAll()}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>重试</Text>
          </PressableScale>
        ) : null}
      </View>
    </Animated.View>
  );
}

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9997,
      elevation: 9997,
      paddingTop: 36,
      paddingHorizontal: spacing.sm,
      paddingBottom: spacing.xs,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.md,
      gap: spacing.xs,
    },
    icon: {
      fontSize: 14,
      color: c.textInverse,
      fontWeight: fontWeight.bold,
    },
    text: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
      color: c.textInverse,
    },
    retryBtn: {
      marginLeft: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: c.brandGlassStrong,
    },
    retryText: {
      color: c.textInverse,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
    },
  });

const useStyles = createThemedStyles(makeStyles);
