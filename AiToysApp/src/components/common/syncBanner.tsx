/**
 * SyncBanner 同步状态条
 *
 * 顶部胶囊条，根据 SyncStore.status 显示不同状态：
 *   - syncing  → 旋转图标 + "正在同步..."
 *   - failed   → ⚠ + "同步失败" + 重试按钮
 *   - offline  → 📡 + "离线状态"
 *   - success  → 默认 3 秒淡出
 *
 * 自动监听 WebSocket 状态变化。
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSyncStore } from '@/store/useSyncStore';
import { palette, spacing, fontSize, fontWeight, radius } from '@/styles/designTokens';
import { PressableScale } from './pressableScale';

export function SyncBanner() {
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
  }, [status === 'syncing', isRefreshing]);

  if (!visible) return null;

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const config = (() => {
    switch (status) {
      case 'syncing':
        return {
          bg: palette.brand,
          icon: <Animated.Text style={[styles.icon, { transform: [{ rotate: rotation }] }]}>⟳</Animated.Text>,
          text: '正在同步…',
          textColor: '#FFFFFF',
        };
      case 'failed':
        return {
          bg: palette.danger,
          icon: <Text style={styles.icon}>⚠</Text>,
          text: error || '同步失败',
          textColor: '#FFFFFF',
        };
      case 'offline':
        return {
          bg: palette.text.tertiary,
          icon: <Text style={styles.icon}>📡</Text>,
          text: '离线状态，显示缓存数据',
          textColor: '#FFFFFF',
        };
      default:
        return {
          bg: palette.success,
          icon: <Text style={styles.icon}>✓</Text>,
          text: '同步完成',
          textColor: '#FFFFFF',
        };
    }
  })();

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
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
        <Text style={[styles.text, { color: config.textColor }]}>{config.text}</Text>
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

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9997,
    elevation: 9997,
    paddingTop: 36, // 顶部状态栏位置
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
    color: '#FFFFFF',
    fontWeight: fontWeight.bold,
  },
  text: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  retryBtn: {
    marginLeft: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
});
