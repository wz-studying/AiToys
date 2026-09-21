/**
 * PressableScale - 带缩放反馈的可点击容器
 *
 * 取代 TouchableOpacity：
 *   - 按下时缩放至 0.95（可配）
 *   - 可选 haptic 反馈
 *   - 可选阴影变化
 *   - nativeDriver 动画，性能更好
 *
 * 用法：
 *   <PressableScale onPress={...}>
 *     <Text>点击</Text>
 *   </PressableScale>
 *
 *   <PressableScale
 *     scaleTo={0.97}
 *     haptic="light"
 *     onPress={...}
 *     style={styles.card}
 *   >
 *     ...
 *   </PressableScale>
 */

import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  ViewStyle,
  GestureResponderEvent,
  Platform,
} from 'react-native';
import { haptic, isHapticAvailable } from '@/utils/hapticUtils';

export type HapticType = 'none' | 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error';

interface PressableScaleProps {
  onPress?: (e: GestureResponderEvent) => void;
  onLongPress?: (e: GestureResponderEvent) => void;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 缩放系数，默认 0.95 */
  scaleTo?: number;
  /** 动画时长（ms），默认 100 */
  duration?: number;
  /** 按下时的透明度，默认 1（不变化） */
  pressedOpacity?: number;
  /** 是否禁用 */
  disabled?: boolean;
  /** 按下时触发 haptic */
  haptic?: HapticType;
  /** 长按时触发 haptic */
  hapticOnLongPress?: HapticType;
  /** hitSlop */
  hitSlop?: number | { top?: number; bottom?: number; left?: number; right?: number };
  /** 测试 id */
  testID?: string;
}

export function PressableScale({
  onPress,
  onLongPress,
  children,
  style,
  scaleTo = 0.95,
  duration = 100,
  pressedOpacity = 1,
  disabled,
  haptic: hapticType = 'none',
  hapticOnLongPress = 'none',
  hitSlop,
  testID,
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.timing(scale, {
      toValue,
      duration,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const handlePressIn = () => {
    animateTo(scaleTo);
    if (hapticType !== 'none') triggerHaptic(hapticType);
  };

  const handlePressOut = () => {
    animateTo(1);
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (onPress) onPress(e);
  };

  const handleLongPress = (e: GestureResponderEvent) => {
    if (hapticOnLongPress !== 'none') triggerHaptic(hapticOnLongPress);
    if (onLongPress) onLongPress(e);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      onLongPress={handleLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      testID={testID}
    >
      <Animated.View
        style={[
          style,
          {
            transform: [{ scale }],
            opacity: pressedOpacity !== 1
              ? scale.interpolate({
                  inputRange: [scaleTo, 1],
                  outputRange: [pressedOpacity, 1],
                  extrapolate: 'clamp',
                })
              : 1,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

function triggerHaptic(type: HapticType) {
  if (!isHapticAvailable && Platform.OS === 'web') return;
  switch (type) {
    case 'light': haptic.light(); break;
    case 'medium': haptic.medium(); break;
    case 'heavy': haptic.heavy(); break;
    case 'selection': haptic.selection(); break;
    case 'success': haptic.success(); break;
    case 'warning': haptic.warning(); break;
    case 'error': haptic.error(); break;
  }
}

export default PressableScale;
