/**
 * Toast 渲染层
 *
 * - 顶部居中显示（statusBar 安全区之上）
 * - 4 种类型配色 + 图标
 * - 支持手动关闭
 * - 打卡类型右侧带 ⭐ +N 分徽章
 *
 * 必须在根 layout 渲染一次：
 *   import { ToastHost } from '@/components/common/ToastHost';
 *   <ToastHost />
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  StatusBar,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import { useToastStore, ToastType, ToastItem } from '@/store/useToastStore';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

const ICONS: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'i',
};

const COLOR_MAP: Record<
  ToastType,
  { bg: string; iconBg: string; iconColor: string; titleColor: string; descColor: string }
> = {
  success: {
    bg: palette.bg.card,
    iconBg: palette.success,
    iconColor: '#FFFFFF',
    titleColor: palette.text.primary,
    descColor: palette.text.secondary,
  },
  error: {
    bg: palette.bg.card,
    iconBg: palette.danger,
    iconColor: '#FFFFFF',
    titleColor: palette.text.primary,
    descColor: palette.text.secondary,
  },
  warning: {
    bg: palette.bg.card,
    iconBg: palette.warning,
    iconColor: '#FFFFFF',
    titleColor: palette.text.primary,
    descColor: palette.text.secondary,
  },
  info: {
    bg: palette.bg.card,
    iconBg: palette.primary,
    iconColor: '#FFFFFF',
    titleColor: palette.text.primary,
    descColor: palette.text.secondary,
  },
};

function ToastCard({ item }: { item: ToastItem }) {
  const hide = useToastStore(s => s.hide);
  const colors = COLOR_MAP[item.type];
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const duration = item.duration ?? 5000;
    if (duration > 0) {
      timerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          hide(item.id);
        }
      }, duration);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [item.id, item.duration, hide]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: false,
      }),
    ]).start();
  }, [translateY, opacity]);

  const onClose = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: false,
      }),
    ]).start(() => {
      if (isMountedRef.current) {
        hide(item.id);
      }
    });
  };

  return (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: colors.bg, transform: [{ translateY }], opacity },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.iconBg }]}>
        <Text style={[styles.iconText, { color: colors.iconColor }]}>
          {ICONS[item.type]}
        </Text>
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.titleColor }]} numberOfLines={2}>
          {item.title}
        </Text>
        {item.description ? (
          <Text
            style={[styles.description, { color: colors.descColor }]}
            numberOfLines={3}
          >
            {item.description}
          </Text>
        ) : null}
      </View>
      {item.points !== undefined ? (
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsStar}>⭐</Text>
          <Text style={styles.pointsText}>+{item.points}分</Text>
        </View>
      ) : null}
      <Pressable hitSlop={10} onPress={onClose} style={styles.closeBtn}>
        <Text style={styles.closeText}>×</Text>
      </Pressable>
    </Animated.View>
  );
}

export function ToastHost() {
  const toasts = useToastStore(s => s.toasts);
  const topInset =
    Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight ?? 24);

  return (
    <View
      style={[
        styles.host,
        { paddingTop: topInset + 8, pointerEvents: 'box-none' as const },
      ]}
    >
      {toasts.map(t => (
        <ToastCard key={t.id} item={t} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    borderRadius: radius.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    ...shadow.medium,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  iconText: {
    fontSize: 16,
    fontWeight: fontWeight.bold,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  description: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warning,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginLeft: spacing.xs,
  },
  pointsStar: {
    fontSize: 12,
    marginRight: 2,
  },
  pointsText: {
    fontSize: fontSize.xs,
    color: '#FFFFFF',
    fontWeight: fontWeight.bold,
  },
  closeBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xxs,
  },
  closeText: {
    fontSize: 18,
    color: palette.text.tertiary,
    fontWeight: fontWeight.medium,
  },
});
