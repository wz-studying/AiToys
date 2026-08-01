/**
 * 网络状态提示条
 *
 * 顶部固定显示，断网时滑入，恢复后自动滑出。
 * 用户可手动关闭（一次会话内不再提示），下次断网再次显示。
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Platform, StatusBar } from 'react-native';
import { useNetworkStatus, dismissOfflineBanner } from '@/hooks/useNetworkStatus';
import { palette, spacing, fontSize, fontWeight, radius } from '@/styles/designTokens';

export function NetworkBanner() {
  const { isOnline, dismissOffline } = useNetworkStatus();
  const slideAnim = useRef(new Animated.Value(-80)).current;

  const visible = !isOnline && !dismissOffline;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : -80,
      duration: 280,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  if (!visible && slideAnim.__getValue() === -80) {
    // 已隐藏且未在动画中 → 不渲染
    return null;
  }

  const handleDismiss = () => {
    dismissOfflineBanner();
  };

  const topInset = Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight ?? 24);

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.container,
        {
          paddingTop: topInset + spacing.xxs,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.bar}>
        <Text style={styles.icon}>📡</Text>
        <View style={styles.content}>
          <Text style={styles.title}>网络已断开</Text>
          <Text style={styles.desc}>部分功能不可用，请检查网络连接</Text>
        </View>
        <TouchableOpacity
          onPress={handleDismiss}
          hitSlop={12}
          style={styles.closeBtn}
        >
          <Text style={styles.closeText}>×</Text>
        </TouchableOpacity>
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
    zIndex: 9998,
    elevation: 9998,
    paddingHorizontal: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  icon: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  desc: {
    fontSize: fontSize.xs,
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: 1,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: fontWeight.medium,
    lineHeight: 24,
  },
});