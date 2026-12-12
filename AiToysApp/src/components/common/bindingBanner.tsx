
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useBindingStore } from '@/store/useBindingStore';
import { palette, spacing, fontSize, radius } from '@/styles/designTokens';
import { boxShadowOf } from '@/styles/shadow';

export function BindingBanner() {
  const router = useRouter();
  const { skippedBinding } = useBindingStore();
  const slideAnim = useRef(new Animated.Value(-72)).current;
  const dismissedRef = useRef(false);

  useEffect(() => {
    if (skippedBinding && !dismissedRef.current) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -72,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  }, [skippedBinding, slideAnim]);

  if (!skippedBinding && (slideAnim as any).value <= -72) {
    return null;
  }

  const handleDismiss = () => {
    dismissedRef.current = true;
    Animated.timing(slideAnim, {
      toValue: -72,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const handleBindNow = () => {
    handleDismiss();
    router.push('/devices/bind');
  };

  const topInset = Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight ?? 24);

  return (
    <Animated.View
      style={[
        { pointerEvents: skippedBinding && !dismissedRef.current ? 'auto' : 'none' },
        styles.container,
        {
          paddingTop: topInset + spacing.xxs,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.bar}>
        <Text style={styles.icon}>🔗</Text>
        <View style={styles.content}>
          <Text style={styles.title}>请先绑定设备</Text>
          <Text style={styles.desc}>绑定小智机器人，解锁完整功能</Text>
        </View>
        <TouchableOpacity
          onPress={handleBindNow}
          hitSlop={8}
          style={styles.bindBtn}
        >
          <Text style={styles.bindBtnText}>去绑定</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleDismiss}
          hitSlop={8}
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
    boxShadow: boxShadowOf({ y: 2, blur: 4, color: '#000', opacity: 0.12 }),
    elevation: 4,
  },
  icon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: '#fff',
    lineHeight: 18,
  },
  desc: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 16,
  },
  bindBtn: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    marginRight: spacing.xs,
  },
  bindBtnText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: '#fff',
  },
  closeBtn: {
    padding: spacing.xxs,
  },
  closeText: {
    fontSize: 20,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '300',
    lineHeight: 22,
  },
});
