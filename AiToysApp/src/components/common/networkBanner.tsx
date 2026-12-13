
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Platform, StatusBar } from 'react-native';
import { useNetworkStatus, dismissOfflineBanner } from '@/hooks/useNetworkStatus';
import { spacing, fontSize, fontWeight, radius } from '@/styles/designTokens';
import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export function NetworkBanner() {
  const styles = useStyles();

  const { isOnline, dismissOffline } = useNetworkStatus();
  const slideAnim = useRef(new Animated.Value(-80)).current;

  const visible = !isOnline && !dismissOffline;

  useEffect(() => {
    // web 端不支持 useNativeDriver，强制用 JS 动画驱动
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : -80,
      duration: 280,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [visible, slideAnim]);

  if (!visible) return null;

  const handleDismiss = () => {
    dismissOfflineBanner();
  };

  const topInset = Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight ?? 24);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          paddingTop: topInset + spacing.xxs,
          transform: [{ translateY: slideAnim }],
          // 用 style.pointerEvents 替换 props.pointerEvents，避免 RN-Web 弃用警告
          pointerEvents: visible ? 'auto' : 'none',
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

const makeStyles = (c: SemanticColors) => StyleSheet.create({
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
    backgroundColor: c.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.card,
    // web 端用 boxShadow（react-native-web 0.20+ 已弃用 shadow*）
    ...(Platform.OS === 'web'
      ? { boxShadow: boxShadowOf({ y: 2, blur: 4, color: c.textPrimary, opacity: 0.15 }) }
      : {
          boxShadow: boxShadowOf({ y: 2, blur: 4, color: c.textPrimary, opacity: 0.15 }),
          elevation: 4,
        }),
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
    color: c.textInverse,
  },
  desc: {
    fontSize: fontSize.xs,
    color: c.textInverse,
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
    color: c.textInverse,
    fontWeight: fontWeight.medium,
    lineHeight: 24,
  },
});

const useStyles = createThemedStyles(makeStyles);
