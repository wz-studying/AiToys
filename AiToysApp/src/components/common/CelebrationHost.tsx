/**
 * 庆祝动画 Host
 *
 * 监听 eventBus 的习惯完成事件，从底部弹出庆祝弹窗，
 * 配合五彩纸屑动画与半透明遮罩。
 *
 * 队列机制：短时间内多次完成时，前一个关闭后自动播放下一个。
 *
 * 用法：在根 layout 挂载一次
 *   <CelebrationHost />
 *
 * 触发方式：
 *   import { eventBus, HabitEvents } from '@/utils/eventBus';
 *   eventBus.emit(HabitEvents.COMPLETED, {
 *     habitName: '刷牙',
 *     childName: '小宝',
 *   });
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
} from '@/utils/eventBus';

interface QueueItem extends HabitCompletedPayload {
  id: number;
}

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
  startX: number;        // 0-1 相对宽度
  color: string;
}

function ConfettiPiece({ index, startX, color }: ConfettiPieceProps) {
  // 每片纸屑独立动画：从底部向上飘+左右摇摆+自转
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // 随机参数（基于 index 稳定，避免重渲染跳动）
  const drift = useMemo(() => (Math.sin(index * 9.7) * 0.25), [index]);
  const rotateTo = useMemo(() => 360 + (index % 2 === 0 ? 360 : -360), [index]);
  const delay = useMemo(() => (index % 7) * 40, [index]);
  const size = useMemo(() => 6 + (index % 4) * 2, [index]);
  const shape = useMemo(() => (index % 3), [index]); // 0 矩形 1 圆形 2 长条

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -SCREEN.height * 0.7,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: drift * SCREEN.width,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(rotate, {
        toValue: rotateTo,
        duration: CONFETTI_DURATION,
        delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(delay + CONFETTI_DURATION - 400),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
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
        { translateX },
        { translateY },
        { rotate: rotateInterpolate },
      ],
      opacity,
    },
  ];

  return <Animated.View style={pieceStyle} pointerEvents="none" />;
}

export function CelebrationHost() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [current, setCurrent] = useState<QueueItem | null>(null);

  // Modal 容器动画（滑入/淡出）
  const slideAnim = useRef(new Animated.Value(SCREEN.height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ============ 监听事件 ============
  useEffect(() => {
    const unsubscribe = eventBus.on(
      HabitEvents.COMPLETED,
      (payload: HabitCompletedPayload) => {
        if (!payload || !payload.habitName || !payload.childName) {
          return;
        }
        const item: QueueItem = {
          id: Date.now() + Math.random(),
          habitName: payload.habitName,
          habitIcon: payload.habitIcon || '✨',
          childName: payload.childName,
          finishedAt: payload.finishedAt || new Date().toISOString(),
          points: payload.points,
          streak: payload.streak,
        };
        setQueue(prev => [...prev, item]);
      }
    );
    return unsubscribe;
  }, []);

  // ============ 队列消费 ============
  useEffect(() => {
    if (current || queue.length === 0) return;

    const [next, ...rest] = queue;
    setCurrent(next);
    setQueue(rest);
  }, [queue, current]);

  // ============ 弹窗进入动画 ============
  useEffect(() => {
    if (!current) return;

    // 清掉旧 timer
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    // 重置到屏幕外
    slideAnim.setValue(SCREEN.height);
    fadeAnim.setValue(0);

    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 9,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();

    // 自动关闭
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

  // ============ 关闭处理 ============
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
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrent(null);
    });
  }, [current, slideAnim, fadeAnim]);

  // 生成纸屑
  const confettiPieces = useMemo(() => {
    if (!current) return null;
    return Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
      <ConfettiPiece
        key={`${current.id}-${i}`}
        index={i}
        startX={Math.random()}
        color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
      />
    ));
  }, [current]);

  // 队列提示
  const queueBadge = queue.length > 0 ? (
    <View style={styles.queueBadge}>
      <Text style={styles.queueBadgeText}>+{queue.length}</Text>
    </View>
  ) : null;

  return (
    <Modal
      visible={!!current}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      {/* 半透明遮罩 */}
      <TouchableWithoutFeedback onPress={handleDismiss}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          {/* 阻止点击穿透到弹窗内容 */}
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              style={[
                styles.sheet,
                { transform: [{ translateY: slideAnim }] },
              ]}
            >
              {/* 关闭按钮 */}
              <Pressable
                hitSlop={12}
                onPress={handleDismiss}
                style={styles.closeBtn}
              >
                <Text style={styles.closeIcon}>×</Text>
              </Pressable>

              {/* 队列提示 */}
              {queueBadge}

              {/* 顶部装饰圆环 */}
              <View style={styles.crownRing}>
                <Text style={styles.crownEmoji}>🎉</Text>
              </View>

              {/* 主标题 */}
              <Text style={styles.title}>太棒了！</Text>

              {/* 副标题 */}
              <View style={styles.subtitleBox}>
                <Text style={styles.subtitle}>
                  <Text style={styles.childName}>{current?.childName}</Text>
                  {'  完成了  '}
                </Text>
                <View style={styles.habitPill}>
                  <Text style={styles.habitIcon}>
                    {current?.habitIcon || '✨'}
                  </Text>
                  <Text style={styles.habitName}>
                    《{current?.habitName}》
                  </Text>
                </View>
              </View>

              {/* 附加信息：连续天数 + 积分 */}
              {(current?.streak || current?.points) ? (
                <View style={styles.metaRow}>
                  {current?.streak ? (
                    <View style={styles.metaItem}>
                      <Text style={styles.metaIcon}>🔥</Text>
                      <Text style={styles.metaText}>
                        连续 {current.streak} 天
                      </Text>
                    </View>
                  ) : null}
                  {current?.points ? (
                    <View style={styles.metaItem}>
                      <Text style={styles.metaIcon}>⭐</Text>
                      <Text style={styles.metaText}>
                        +{current.points} 分
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* 主操作按钮 */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleDismiss}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>看到啦，继续加油！</Text>
              </TouchableOpacity>

              <Text style={styles.hint}>点击任意处关闭</Text>

              {/* 纸屑动画层（覆盖整个 Modal） */}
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
    fontSize: fontSize.xxxl + 4,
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

  // 纸屑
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
});

export default CelebrationHost;
