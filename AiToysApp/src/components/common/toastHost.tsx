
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
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

const ICONS: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'i',
};

function toneOf(c: SemanticColors, type: ToastType): string {
  switch (type) {
    case 'error':
      return c.danger;
    case 'warning':
      return c.warning;
    case 'info':
      return c.info;
    default:
      return c.success;
  }
}

function ToastCard({ item }: { item: ToastItem }) {
  const styles = useStyles();
  const c = useSemanticColors();
  const hide = useToastStore((s) => s.hide);
  const tone = toneOf(c, item.type);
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
        { backgroundColor: c.card, transform: [{ translateY }], opacity },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: tone }]}>
        <Text style={[styles.iconText, { color: c.textInverse }]}>
          {ICONS[item.type]}
        </Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        {item.description ? (
          <Text
            style={styles.description}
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
  const styles = useStyles();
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

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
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
    color: c.textPrimary,
  },
  description: {
    fontSize: fontSize.xs,
    marginTop: 2,
    color: c.textSecondary,
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.warning,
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
    color: c.textInverse,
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
    color: c.textTertiary,
    fontWeight: fontWeight.medium,
  },
});

const useStyles = createThemedStyles(makeStyles);
