import React from 'react';
import { Animated, Text, View } from 'react-native';

import { useAccountSwitchStyles } from '../styles';

interface SwitchOverlayProps {
  slide: Animated.Value;
  label: string;
}

/** 切换账号全屏遮罩，从右向左滑入 */
export function SwitchOverlay({ slide, label }: SwitchOverlayProps) {
  const styles = useAccountSwitchStyles();

  return (
    <Animated.View
      style={[
        styles.switchOverlay,
        { pointerEvents: 'none' },
        {
          transform: [
            {
              translateX: slide.interpolate({
                inputRange: [-1, 0, 1],
                outputRange: [-1000, 0, 0],
              }),
            },
          ],
          opacity: slide.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [0, 1, 1],
          }),
        },
      ]}
    >
      <View style={styles.switchContent}>
        <Text style={styles.switchEmoji}>🔄</Text>
        <Text style={styles.switchTitle}>正在切换账号…</Text>
        <Text style={styles.switchSub}>{label}</Text>
      </View>
    </Animated.View>
  );
}
