import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, TouchableOpacity, View } from 'react-native';

import { boxShadowOf } from '@/styles/shadow';
import { orbitColors } from '../orbitColors';
import { PLANET_COLORS, type OrbitTaskItem } from './layout';
import { planetStyles } from './styles';

interface PlanetDotProps {
  task: OrbitTaskItem;
  colorIndex: number;
  isActive?: boolean;
  isHighlighted?: boolean;
  onActivate?: () => void;
  onPress?: () => void;
}

const WEB = Platform.OS === 'web';
const IOS = Platform.OS === 'ios';

/** 轨道星球：呼吸光晕、打卡高亮脉冲环、+1 飞升 */
export function PlanetDot({
  task,
  colorIndex,
  isActive,
  isHighlighted,
  onActivate,
  onPress,
}: PlanetDotProps) {
  const isDone = task.checkInStatus === 'completed';

  const glowAnim = useRef(new Animated.Value(isDone ? 0.55 : 0.22)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const hoverAnim = useRef(new Animated.Value(1)).current;
  const highlightAnim = useRef(new Animated.Value(0)).current;

  // 已完成星球走 2000ms 金色呼吸，未完成保持静态淡紫
  useEffect(() => {
    if (!isDone) {
      glowAnim.setValue(0.22);
      scaleAnim.setValue(1);
      return;
    }
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(glowAnim, {
            toValue: 0.78,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: !WEB,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: !WEB,
          }),
        ]),
        Animated.parallel([
          Animated.timing(glowAnim, {
            toValue: 0.55,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: !WEB,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: !WEB,
          }),
        ]),
      ]),
    );
    glowLoop.start();
    return () => {
      glowLoop.stop();
      glowAnim.setValue(0.55);
      scaleAnim.setValue(1);
    };
  }, [isDone, glowAnim, scaleAnim]);

  useEffect(() => {
    Animated.timing(hoverAnim, {
      toValue: isActive ? 1.15 : 1,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: !WEB,
    }).start();
  }, [isActive, hoverAnim]);

  // 打卡完成瞬间的金色脉冲环
  useEffect(() => {
    if (!isHighlighted) {
      highlightAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(highlightAnim, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: !WEB,
        }),
        Animated.timing(highlightAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: !WEB,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      highlightAnim.setValue(0);
    };
  }, [isHighlighted, highlightAnim]);

  const pressIn = () => {
    Animated.timing(hoverAnim, {
      toValue: 1.15,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: !WEB,
    }).start();
  };

  const pressOut = () => {
    if (isActive) return;
    Animated.timing(hoverAnim, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: !WEB,
    }).start();
  };

  const handlePress = () => {
    onActivate?.();
    onPress?.();
  };

  const glowColor = isDone ? orbitColors.glowDone : orbitColors.glowIdle;
  const glowOpacity = isDone ? 0.8 : 0.35;
  const glowRadius = isDone ? 30 : 22;
  const androidGlowOpacity = isDone ? 0.55 : 0.18;

  return (
    <View style={planetStyles.dotWrapper}>
      {WEB ? (
        <Animated.View
          style={[
            planetStyles.glowLayer,
            {
              backgroundColor: isDone ? orbitColors.planetDone : orbitColors.planetIdleGlow,
              opacity: glowAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />
      ) : null}

      {IOS ? (
        <Animated.View
          style={[
            planetStyles.glowLayer,
            {
              backgroundColor: isDone ? orbitColors.planetDone : orbitColors.planetIdleGlow,
              boxShadow: boxShadowOf({ blur: glowRadius, color: glowColor, opacity: glowOpacity }),
              opacity: glowAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />
      ) : null}

      {isHighlighted ? (
        <>
          <Animated.View
            style={[
              planetStyles.highlightRing,
              {
                borderColor: orbitColors.pulseInner,
                borderWidth: 3,
                opacity: highlightAnim,
                transform: [
                  {
                    scale: highlightAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.6],
                    }),
                  },
                ],
                pointerEvents: 'none',
              },
            ]}
          />
          <Animated.View
            style={[
              planetStyles.highlightRing,
              {
                borderColor: orbitColors.pulseOuter,
                borderWidth: 2,
                opacity: highlightAnim.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [0, 0.6, 0],
                }),
                transform: [
                  {
                    scale: highlightAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 2.2],
                    }),
                  },
                ],
                pointerEvents: 'none',
              },
            ]}
          />
          <Animated.Text
            style={[
              planetStyles.plusOneFloat,
              {
                opacity: highlightAnim.interpolate({
                  inputRange: [0, 0.2, 1],
                  outputRange: [0, 1, 0],
                }),
                transform: [
                  {
                    translateY: highlightAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -36],
                    }),
                  },
                  {
                    scale: highlightAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0.6, 1.2, 0.9],
                    }),
                  },
                ],
                pointerEvents: 'none',
              },
            ]}
          >
            +1 ✨
          </Animated.Text>
        </>
      ) : null}

      {Platform.OS === 'android' ? (
        <>
          <View
            style={[
              planetStyles.glowLayerAndroid,
              { backgroundColor: glowColor, opacity: androidGlowOpacity, elevation: 24 },
            ]}
          />
          <Animated.View
            style={[
              planetStyles.glowLayer,
              {
                backgroundColor: isDone ? orbitColors.planetDone : orbitColors.planetIdleGlow,
                opacity: glowAnim,
                transform: [{ scale: scaleAnim }],
                elevation: 24,
              },
            ]}
          />
        </>
      ) : null}

      <View
        style={[
          planetStyles.dot,
          {
            backgroundColor: isDone ? orbitColors.planetDone : orbitColors.planetIdle,
            transform: [{ scale: hoverAnim }],
          },
        ]}
        {...({
          onMouseEnter: pressIn,
          onMouseLeave: pressOut,
        } as object)}
      >
        <TouchableOpacity
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          onPress={handlePress}
          onPressIn={pressIn}
          onPressOut={pressOut}
          activeOpacity={1}
        >
          <Text style={planetStyles.dotIcon}>{isDone ? '✨' : (task.icon ?? '🌙')}</Text>
          {isDone ? (
            <View style={planetStyles.checkBadge}>
              <Text style={planetStyles.checkIcon}>✓</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}
