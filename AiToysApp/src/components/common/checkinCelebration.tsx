/**
 * 打卡完成激励动画
 *
 * 用法：
 *   const { isVisible, show, props } = useCheckinCelebration();
 *
 *   <TouchableOpacity onPress={async () => {
 *     await api.checkin(taskId);
 *     show({ points: 10, phrase: '太棒了！今天又完成一项任务' });
 *     refreshList();
 *   }}>
 *     打卡
 *   </TouchableOpacity>
 *
 *   <CheckinCelebration {...props} />
 *
 * 动画序列（总时长 ~2.4s）：
 *  t=0    中央 Emoji 放大出现（spring）
 *  t=0.1  4 颗星星/彩纸向四周飞散
 *  t=0.2  积分 +N 从右上角上飘
 *  t=0.3  激励语弹性入场
 *  t=2.0  整体淡出
 *  t=2.4  卸载
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {
  palette,
  spacing,
  fontSize,
  fontWeight,
  radius,
  shadow,
} from '@/styles/designTokens';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

/* ── 随机 Emoji ─────────────────────────────── */
const EMOJI_POOL = ['⭐', '🌟', '🎉', '🎊', '🏆'];
const CONFETTI_POOL = ['⭐', '🌟', '✨', '💫', '🎉', '🎊'];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

interface ConfettiParticle {
  id: number;
  emoji: string;
  angle: number;
  distance: number;
  size: number;
}

interface Props {
  visible: boolean;
  phrase: string;
  points: number;
  onDone?: () => void;
}

export function CheckinCelebration({
  visible,
  phrase,
  points,
  onDone,
}: Props) {
  const [centerEmoji, setCenterEmoji] = useState('⭐');
  const [confetti, setConfetti] = useState<ConfettiParticle[]>([]);

  // 中央 emoji
  const centerScale = useSharedValue(0);
  const centerOpacity = useSharedValue(0);

  // 激励语
  const phraseScale = useSharedValue(0);
  const phraseOpacity = useSharedValue(0);

  // 积分
  const pointsY = useSharedValue(0);
  const pointsOpacity = useSharedValue(0);

  // 整体遮罩
  const overlayOpacity = useSharedValue(0);

  // 关闭
  const exit = () => {
    setCenterEmoji('⭐');
    setConfetti([]);
    onDone?.();
  };

  useEffect(() => {
    if (!visible) return;

    setCenterEmoji(rand(EMOJI_POOL));
    setConfetti(
      Array.from({ length: 6 }).map((_, i) => ({
        id: i,
        emoji: rand(CONFETTI_POOL),
        angle: (Math.PI * 2 * i) / 6 + Math.random() * 0.4,
        distance: 80 + Math.random() * 80,
        size: 16 + Math.random() * 16,
      })),
    );

    // 入场
    overlayOpacity.value = withTiming(1, { duration: 200 });
    centerOpacity.value = withTiming(1, { duration: 150 });
    centerScale.value = withSpring(1, { damping: 6, stiffness: 120 });

    phraseScale.value = withDelay(250, withSpring(1, { damping: 7, stiffness: 130 }));
    phraseOpacity.value = withDelay(250, withTiming(1, { duration: 220 }));

    pointsOpacity.value = withDelay(200, withTiming(1, { duration: 200 }));
    pointsY.value = withDelay(
      200,
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(-80, { duration: 1200, easing: Easing.out(Easing.cubic) }),
      ),
    );

    // 退场
    const exitTimer = setTimeout(() => {
      centerOpacity.value = withTiming(0, { duration: 200 });
      phraseOpacity.value = withTiming(0, { duration: 250 });
      pointsOpacity.value = withTiming(0, { duration: 200 });
      overlayOpacity.value = withTiming(0, { duration: 250 });
      setTimeout(exit, 280);
    }, 2000);

    return () => clearTimeout(exitTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const centerStyle = useAnimatedStyle(() => ({
    opacity: centerOpacity.value,
    transform: [{ scale: centerScale.value }],
  }));

  const phraseStyle = useAnimatedStyle(() => ({
    opacity: phraseOpacity.value,
    transform: [{ scale: phraseScale.value }],
  }));

  const pointsStyle = useAnimatedStyle(() => ({
    opacity: pointsOpacity.value,
    transform: [{ translateY: pointsY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none">
      <Animated.View style={[styles.overlay, overlayStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={exit} />

        {/* 中央 Emoji */}
        <Animated.View style={[styles.centerBox, centerStyle]}>
          <View style={styles.centerCircle}>
            <Text style={styles.centerEmoji}>{centerEmoji}</Text>
          </View>
        </Animated.View>

        {/* 彩纸/星星飞散 */}
        {confetti.map(p => (
          <Confetti
            key={p.id}
            particle={p}
            parentVisible={visible}
          />
        ))}

        {/* 激励语 */}
        <Animated.View style={[styles.phraseBox, phraseStyle]}>
          <Text style={styles.phraseText}>{phrase}</Text>
        </Animated.View>

        {/* 右上积分上飘 */}
        <Animated.View style={[styles.pointsBadge, pointsStyle]}>
          <Text style={styles.pointsStar}>⭐</Text>
          <Text style={styles.pointsText}>+{points}分</Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

/* ── 单个彩纸粒子 ───────────────────────────── */
function Confetti({
  particle,
  parentVisible,
}: {
  particle: ConfettiParticle;
  parentVisible: boolean;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!parentVisible) return;
    opacity.value = withTiming(1, { duration: 100 });
    progress.value = withDelay(
      100,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentVisible]);

  const style = useAnimatedStyle(() => {
    const tx = Math.cos(particle.angle) * particle.distance * progress.value;
    const ty = Math.sin(particle.angle) * particle.distance * progress.value - 30;
    const rotate = progress.value * 360;
    return {
      opacity: opacity.value * (1 - progress.value * 0.7),
      transform: [
        { translateX: tx },
        { translateY: ty },
        { rotate: `${rotate}deg` },
        { scale: 0.6 + progress.value * 0.6 },
      ],
    } as any;
  });

  return (
    <Animated.Text style={[styles.confetti, { fontSize: particle.size }, style as any]}>
      {particle.emoji}
    </Animated.Text>
  );
}

/* ── 便捷 hook：自动管理 props，支持队列连击 ──────── */
interface ShowParams {
  phrase: string;
  points: number;
}

export function useCheckinCelebration() {
  const [state, setState] = useState<{
    visible: boolean;
    phrase: string;
    points: number;
  }>({ visible: false, phrase: '', points: 0 });
  // 庆典队列：支持连续打卡多次触发
  const queueRef = useRef<ShowParams[]>([]);
  const isShowingRef = useRef(false);

  const playNext = () => {
    if (queueRef.current.length === 0) {
      isShowingRef.current = false;
      setState({ visible: false, phrase: '', points: 0 });
      return;
    }
    isShowingRef.current = true;
    const next = queueRef.current.shift()!;
    setState({ visible: true, phrase: next.phrase, points: next.points });
  };

  const hide = () => {
    // 关闭当前 → 播放下一个
    isShowingRef.current = false;
    setState(s => ({ ...s, visible: false }));
    // 延迟播放下一个，等 Modal unmount
    setTimeout(playNext, 300);
  };

  const show = (params: ShowParams) => {
    if (!isShowingRef.current) {
      // 当前无庆典，立即播放
      isShowingRef.current = true;
      setState({ visible: true, phrase: params.phrase, points: params.points });
    } else {
      // 已有庆典在播放，加入队列
      queueRef.current.push(params);
    }
  };

  return {
    isVisible: state.visible,
    show,
    hide,
    props: {
      visible: state.visible,
      phrase: state.phrase,
      points: state.points,
      onDone: hide,
    },
  };
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.large,
  },
  centerEmoji: {
    fontSize: 80,
  },
  confetti: {
    position: 'absolute',
  },
  phraseBox: {
    position: 'absolute',
    bottom: '32%',
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: palette.bg.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.card,
    alignItems: 'center',
    ...shadow.large,
  },
  phraseText: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
  pointsBadge: {
    position: 'absolute',
    top: SCREEN_H * 0.18,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    ...shadow.medium,
  },
  pointsStar: {
    fontSize: 16,
    marginRight: 4,
  },
  pointsText: {
    fontSize: fontSize.md,
    color: '#FFFFFF',
    fontWeight: fontWeight.bold,
  },
});
