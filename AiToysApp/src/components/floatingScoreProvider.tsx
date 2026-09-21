/**
 * FloatingScoreContext
 *
 * 全局积分飘字动画系统
 *
 * 用法：
 *   1. 在根组件包装 <FloatingScoreProvider>
 *   2. 调用 showFloatingPoints(+10)
 *
 * 效果：从屏幕中央偏上向上飘出 "+N 积分 ✨"，持续 1.4 秒后消失
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { palette, fontSize, fontWeight } from '@/styles/designTokens';

interface FloatingItem {
  id: number;
  points: number;
}

interface FloatingScoreContextValue {
  showPoints: (points: number) => void;
}

const FloatingScoreContext = createContext<FloatingScoreContextValue>({
  showPoints: () => {},
});

export function useFloatingPoints() {
  return useContext(FloatingScoreContext);
}

const { width: SCREEN_W } = Dimensions.get('window');
const ITEM_H = 52; // 每个飘字高度
const MAX_ITEMS = 3; // 同时最多显示几个

/** 飘字单元 */
function FloatingScoreItem({
  points,
  onDone,
}: {
  points: number;
  onDone: () => void;
}) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.6);

  const start = () => {
    translateY.value = 0;
    opacity.value = 0;
    scale.value = 0.6;

    translateY.value = withTiming(-80, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });

    opacity.value = withSequence(
      withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 600 }),
      withTiming(0, { duration: 300, easing: Easing.in(Easing.cubic) }),
    );

    scale.value = withSequence(
      withTiming(1.1, { duration: 230, easing: Easing.out(Easing.back(2)) }),
      withTiming(1, { duration: 200 }),
    );
  };

  const handleDone = () => {
    onDone();
  };

  React.useEffect(() => {
    start();
    const timer = setTimeout(() => {
      handleDone();
    }, 1200); // 任务规范：1.2 秒
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ] as any,
  })) as any;

  return (
    <Animated.View style={[styles.floatItem, animatedStyle]}>
      <Text style={styles.floatText}>+{points} 积分 ✨</Text>
    </Animated.View>
  );
}

/** 全局飘字容器 — 放在根组件内 */
export function FloatingScoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<FloatingItem[]>([]);
  const counterRef = useRef(0);

  const showPoints = useCallback((points: number) => {
    const id = ++counterRef.current;
    setItems((prev) => {
      const next = [...prev, { id, points }];
      // 超出容量则丢弃最早的
      return next.slice(-MAX_ITEMS);
    });
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <FloatingScoreContext.Provider value={{ showPoints }}>
      {children}

      {/* 全屏遮罩（拦截点击防误触） */}
      {items.length > 0 && (
        <TouchableWithoutFeedback>
          <View style={styles.overlay} pointerEvents="box-only">
            {items.map((item) => (
              <FloatingScoreItem
                key={item.id}
                points={item.points}
                onDone={() => removeItem(item.id)}
              />
            ))}
          </View>
        </TouchableWithoutFeedback>
      )}
    </FloatingScoreContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    alignItems: 'center',
    pointerEvents: 'box-only',
  },
  floatItem: {
    position: 'absolute',
    top: '30%',
    width: SCREEN_W * 0.7,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.95)',
    borderRadius: 26,
    paddingVertical: 10,
    paddingHorizontal: 24,
    shadowColor: '#B8860B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  floatText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#7B3F00',
    letterSpacing: 1,
  },
});
