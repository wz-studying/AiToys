import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { boxShadowOf } from '@/styles/shadow';
import { orbitColors } from '../orbitColors';
import { CENTER_AVATAR_SIZE } from './layout';
import { orbitStyles } from './styles';

/** 中心儿童头像：蓝紫弥散光晕 + SVG 渐变圆盘 */
export function CenterAvatar() {
  const glowAnim = useRef(new Animated.Value(0.5)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(glowAnim, {
            toValue: 0.68,
            duration: 1450,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(scaleAnim, {
            toValue: 1.06,
            duration: 1450,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
        Animated.parallel([
          Animated.timing(glowAnim, {
            toValue: 0.5,
            duration: 1450,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 1450,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ]),
    );
    glowLoop.start();
    return () => {
      glowLoop.stop();
      glowAnim.setValue(0.5);
      scaleAnim.setValue(1);
    };
  }, [glowAnim, scaleAnim]);

  return (
    <View style={orbitStyles.centerWrapper}>
      <Animated.View
        style={[
          orbitStyles.centerGlowLayer,
          {
            opacity: glowAnim,
            transform: [{ scale: scaleAnim }],
            boxShadow: boxShadowOf({ blur: 16, color: orbitColors.centerGlow, opacity: 0.6 }),
          },
        ]}
      />
      {Platform.OS !== 'web' ? (
        <View style={[orbitStyles.centerHaloRing, { pointerEvents: 'none' }]} />
      ) : null}
      <View style={orbitStyles.centerAvatar}>
        <Svg
          width={CENTER_AVATAR_SIZE}
          height={CENTER_AVATAR_SIZE}
          style={[orbitStyles.centerAvatarGradient, { pointerEvents: 'none' }]}
        >
          <Defs>
            <LinearGradient id="centerAvatarGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={orbitColors.avatarGradientFrom} stopOpacity="1" />
              <Stop offset="1" stopColor={orbitColors.avatarGradientTo} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={CENTER_AVATAR_SIZE / 2}
            cy={CENTER_AVATAR_SIZE / 2}
            r={CENTER_AVATAR_SIZE / 2}
            fill="url(#centerAvatarGrad)"
          />
        </Svg>
        <Text style={orbitStyles.centerAvatarEmoji}>👶</Text>
      </View>
    </View>
  );
}
