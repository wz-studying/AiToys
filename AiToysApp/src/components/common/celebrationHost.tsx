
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
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { confetti } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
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

const CONFETTI_COLORS = confetti;

interface ConfettiPieceProps {
  index: number;
  startX: number;
  color: string;
}

function ConfettiPiece({ index, startX, color }: ConfettiPieceProps) {
  const styles = useStyles();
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

  return <Animated.View style={[pieceStyle as any, { pointerEvents: 'none' }]} />;
}

// ============== 习惯打卡庆祝内容 ==============
interface HabitCelebrationProps {
  data: HabitQueueItem;
  onDismiss: () => void;
}

function HabitCelebrationContent(props: HabitCelebrationProps) {
  const styles = useStyles();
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
  const styles = useStyles();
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
  const styles = useStyles();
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

              <View style={[styles.confettiLayer, { pointerEvents: 'none' }]}>
                {confettiPieces}
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'flex-end',
  },

  sheet: {
    backgroundColor: c.card,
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
    color: c.textTertiary,
    fontWeight: fontWeight.medium,
    lineHeight: 26,
  },

  queueBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    backgroundColor: c.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    zIndex: 10,
  },
  queueBadgeText: {
    color: c.textInverse,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },

  crownRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: c.brandTint,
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
    color: c.textPrimary,
    marginBottom: spacing.lg,
    letterSpacing: 2,
  },

  subtitleBox: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: c.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  childName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: c.brand,
  },
  habitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.brandTint,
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
    color: c.brandText,
  },

  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.cardAlt,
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
    color: c.textPrimary,
    fontWeight: fontWeight.medium,
  },

  actionBtn: {
    backgroundColor: c.brand,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    ...shadow.brand,
  },
  actionBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  hint: {
    fontSize: fontSize.xs,
    color: c.textTertiary,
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
    color: c.textPrimary,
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
    backgroundColor: c.tints.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 2,
    borderColor: c.warning,
  },
  medalGridBadgeMore: {
    backgroundColor: c.cardAlt,
    borderColor: c.border,
  },
  medalGridIcon: {
    fontSize: 26,
  },
  medalGridName: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
    fontWeight: fontWeight.medium,
  },
  medalEncourage: {
    fontSize: fontSize.md,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
});

export default CelebrationHost;

const useStyles = createThemedStyles(makeStyles);
