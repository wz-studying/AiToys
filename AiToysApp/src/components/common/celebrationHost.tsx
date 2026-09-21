/**
 * 庆祝动画 Host
 *
 * 监听 eventBus 的事件，从底部弹出庆祝弹窗，配套五彩纸屑动画。
 *
 * 支持两种事件：
 *  - HabitEvents.COMPLETED    → 习惯打卡完成庆祝
 *  - HabitEvents.MEDAL_UNLOCKED → 勋章解锁庆祝（勋章专版）
 *
 * 队列机制：短时间内多次完成时，前一个关闭后自动播放下一个。
 *
 * 用法：在根 layout 挂载一次
 *   <CelebrationHost />
 *
 * 触发方式：
 *   import { eventBus, HabitEvents } from '@/utils/eventBusUtils';
 *   eventBus.emit(HabitEvents.COMPLETED, { habitName, childName });
 *   eventBus.emit(HabitEvents.MEDAL_UNLOCKED, { medals, childName });
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  Pressable,
  Platform,
} from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import {
  eventBus,
  HabitEvents,
  type HabitCompletedPayload,
  type MedalUnlockedPayload,
} from '@/utils/eventBusUtils';

type HabitQueueItem = HabitCompletedPayload & { id: number };
type MedalQueueItem = MedalUnlockedPayload & { id: number };

type QueueItem =
  | { type: 'habit'; data: HabitQueueItem }
  | { type: 'medal'; data: MedalQueueItem };

const SCREEN = Dimensions.get('window');
const CONFETTI_COUNT = 28;
const CONFETTI_DURATION = 1800; // ms
const VISIBLE_DURATION = 2400; // 弹窗整体停留 ms

const CONFETTI_COLORS = [
  '#FF85A2', // 粉
  '#FF8A65', // 橙
  '#FFB74D', // 黄
  '#4DB6AC', // 青
  '#7E57C2', // 紫
  '#42A5F5', // 蓝
];

interface ConfettiPieceProps {
  index: number;
  startX: number;
  color: string;
}

function ConfettiPiece({ index, startX, color }: ConfettiPieceProps) {
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const drift = useMemo(() => Math.sin(index * 9.7) * 0.25, [index]);
  const rotateTo = useMemo(() => 360 + (index % 2 === 0 ? 360 : -360), [index]);
  const delay = useMemo(() => (index % 7) * 40, [index]);
  const size = useMemo(() => 6 + (index % 4) * 2, [index]);
  const shape = useMemo(() => index % 3, [index]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -SCREEN.height * 0.7,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateX, {
        toValue: drift * SCREEN.width,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(rotate, {
        toValue: rotateTo,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.sequence([
        Animated.delay(delay + CONFETTI_DURATION - 400),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    ]).start();
  }, []);

  const rotateInterpolate = rotate.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const pieceStyle = [
    styles.confetti,
    {
      left: `${startX * 100}%`,
      width: size,
      height: shape === 2 ? size * 0.4 : size,
      borderRadius: shape === 1 ? size / 2 : 2,
      backgroundColor: color,
      transform: [
        { translateX } as any,
        { translateY } as any,
        { rotate: rotateInterpolate },
      ],
      opacity,
    },
  ];

  return <Animated.View style={pieceStyle as any} pointerEvents="none" />;
}

// ============== 习惯打卡庆祝内容 ==============
interface HabitCelebrationProps {
  data: HabitQueueItem;
  onDismiss: () => void;
}

function HabitCelebrationContent(props: HabitCelebrationProps) {
  const { data, onDismiss } = props;
  return (
    <>
      <View style={styles.crownRing}>
        <Text style={styles.crownEmoji}>🎉</Text>
      </View>
      <Text style={styles.title}>太棒了！</Text>
      <View style={styles.subtitleBox}>
        <Text style={styles.subtitle}>
          <Text style={styles.childName}>{data.childName}</Text>
          {'  完成了  '}
        </Text>
        <View style={styles.habitPill}>
          <Text style={styles.habitIcon}>{data.habitIcon || '✨'}</Text>
          <Text style={styles.habitName}>《{data.habitName}》</Text>
        </View>
      </View>
      {data.streak || data.points ? (
        <View style={styles.metaRow}>
          {data.streak ? (
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>🔥</Text>
              <Text style={styles.metaText}>连续 {data.streak} 天</Text>
            </View>
          ) : null}
          {data.points ? (
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>⭐</Text>
              <Text style={styles.metaText}>+{data.points} 分</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={onDismiss}
        activeOpacity={0.8}
      >
        <Text style={styles.actionBtnText}>看到啦，继续加油！</Text>
      </TouchableOpacity>
      <Text style={styles.hint}>点击任意处关闭</Text>
    </>
  );
}

// ============== 勋章解锁庆祝内容 ==============
interface MedalCelebrationProps {
  data: MedalQueueItem;
  onDismiss: () => void;
}

function MedalCelebrationContent(props: MedalCelebrationProps) {
  const { data, onDismiss } = props;
  const count = data.medals.length;
  return (
    <>
      <View style={styles.crownRing}>
        <Text style={styles.crownEmoji}>🏅</Text>
      </View>
      <Text style={styles.medalTitle}>
        {count === 1
          ? '🎊 新勋章解锁！'
          : `🎊 一次获得 ${count} 枚勋章！`}
      </Text>

      <View style={styles.medalGrid}>
        {data.medals.slice(0, 4).map((m) => (
          <View key={String(m.id)} style={styles.medalGridItem}>
            <View style={styles.medalGridBadge}>
              <Text style={styles.medalGridIcon}>{m.icon}</Text>
            </View>
            <Text style={styles.medalGridName} numberOfLines={1}>
              {m.name}
            </Text>
          </View>
        ))}
        {count > 4 && (
          <View style={styles.medalGridItem}>
            <View style={[styles.medalGridBadge, styles.medalGridBadgeMore]}>
              <Text style={styles.medalGridIcon}>+{count - 4}</Text>
            </View>
            <Text style={styles.medalGridName}>更多</Text>
          </View>
        )}
      </View>

      <Text style={styles.medalEncourage}>
        {data.childName} 真棒！继续加油哦 ✨
      </Text>

      <TouchableOpacity
        style={styles.actionBtn}
        onPress={onDismiss}
        activeOpacity={0.8}
      >
        <Text style={styles.actionBtnText}>
          {count === 1 ? '太棒了！' : `获得 ${count} 枚勋章！`}
        </Text>
      </TouchableOpacity>
      <Text style={styles.hint}>点击任意处关闭</Text>
    </>
  );
}

// ============== 主 Host 组件 ==============
export function CelebrationHost() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [current, setCurrent] = useState<QueueItem | null>(null);

  const slideAnim = useRef(new Animated.Value(SCREEN.height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsubHabit = eventBus.on(
      HabitEvents.COMPLETED,
      (payload: HabitCompletedPayload) => {
        if (!payload || !payload.habitName || !payload.childName) return;
        setQueue((prev) => [
          ...prev,
          {
            type: 'habit',
            data: {
              id: Date.now() + Math.random(),
              habitName: payload.habitName,
              habitIcon: payload.habitIcon || '✨',
              childName: payload.childName,
              finishedAt: payload.finishedAt || new Date().toISOString(),
              points: payload.points,
              streak: payload.streak,
            },
          },
        ]);
      },
    );

    const unsubMedal = eventBus.on(
      HabitEvents.MEDAL_UNLOCKED,
      (payload: MedalUnlockedPayload) => {
        if (!payload || !payload.medals?.length || !payload.childName) return;
        setQueue((prev) => [
          ...prev,
          {
            type: 'medal',
            data: {
              id: Date.now() + Math.random(),
              medals: payload.medals,
              childName: payload.childName,
              streakDays: payload.streakDays,
              totalCheckins: payload.totalCheckins,
            },
          },
        ]);
      },
    );

    return () => {
      unsubHabit();
      unsubMedal();
    };
  }, []);

  useEffect(() => {
    if (current || queue.length === 0) return;
    const [next, ...rest] = queue;
    setCurrent(next);
    setQueue(rest);
  }, [queue, current]);

  useEffect(() => {
    if (!current) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    slideAnim.setValue(SCREEN.height);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: Platform.OS !== 'web',
        tension: 50,
        friction: 9,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
    closeTimerRef.current = setTimeout(() => {
      handleDismiss();
    }, VISIBLE_DURATION);
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const handleDismiss = useCallback(() => {
    if (!current) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN.height,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setCurrent(null);
    });
  }, [current, slideAnim, fadeAnim]);

  const confettiPieces = useMemo(() => {
    if (!current) return null;
    const itemId = current.data.id;
    return Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
      <ConfettiPiece
        key={`${itemId}-${i}`}
        index={i}
        startX={Math.random()}
        color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
      />
    ));
  }, [current]);

  const queueBadge =
    queue.length > 0 ? (
      <View style={styles.queueBadge}>
        <Text style={styles.queueBadgeText}>+{queue.length}</Text>
      </View>
    ) : null;

  const isHabit = current?.type === 'habit';
  const isMedal = current?.type === 'medal';

  return (
    <Modal
      visible={!!current}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={handleDismiss}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              style={[
                styles.sheet,
                { transform: [{ translateY: slideAnim }] },
              ]}
            >
              <Pressable
                hitSlop={12}
                onPress={handleDismiss}
                style={styles.closeBtn}
              >
                <Text style={styles.closeIcon}>×</Text>
              </Pressable>

              {queueBadge}

              {isHabit && (
                <HabitCelebrationContent
                  data={current.data}
                  onDismiss={handleDismiss}
                />
              )}

              {isMedal && (
                <MedalCelebrationContent
                  data={current.data}
                  onDismiss={handleDismiss}
                />
              )}

              <View style={styles.confettiLayer} pointerEvents="none">
                {confettiPieces}
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },

  sheet: {
    backgroundColor: palette.bg.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
    minHeight: SCREEN.height * 0.55,
    ...shadow.heavy,
    overflow: 'hidden',
  },

  closeBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  closeIcon: {
    fontSize: 24,
    color: palette.text.tertiary,
    fontWeight: fontWeight.medium,
    lineHeight: 26,
  },

  queueBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    backgroundColor: palette.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    zIndex: 10,
  },
  queueBadgeText: {
    color: palette.text.inverse,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },

  crownRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  crownEmoji: {
    fontSize: 52,
  },

  title: {
    fontSize: fontSize.xxl + 4,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.lg,
    letterSpacing: 2,
  },

  subtitleBox: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  childName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.primary,
  },
  habitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    gap: 6,
  },
  habitIcon: {
    fontSize: 18,
  },
  habitName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.primaryDark,
  },

  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    gap: 4,
  },
  metaIcon: {
    fontSize: 14,
  },
  metaText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },

  actionBtn: {
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    ...shadow.brand,
  },
  actionBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  hint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.md,
  },

  confettiLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  confetti: {
    position: 'absolute',
    bottom: 20,
  },

  // ===== 勋章解锁庆祝 =====
  medalTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.lg,
    letterSpacing: 1,
  },
  medalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  medalGridItem: {
    alignItems: 'center',
    width: 72,
  },
  medalGridBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF7E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  medalGridBadgeMore: {
    backgroundColor: '#F0F0F0',
    borderColor: '#D0D0D0',
  },
  medalGridIcon: {
    fontSize: 26,
  },
  medalGridName: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    textAlign: 'center',
    fontWeight: fontWeight.medium,
  },
  medalEncourage: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
});

export default CelebrationHost;
