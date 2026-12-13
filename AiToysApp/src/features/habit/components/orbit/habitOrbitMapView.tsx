import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { eventBus, HabitEvents } from '@/utils/eventBusUtils';
import { calcPlanetPositions, MAX_TASKS, NIGHT_SKY_STARS, type OrbitTaskItem } from './layout';
import { orbitStyles } from './styles';
import { PlanetDot } from './planetDot';
import { CenterAvatar } from './centerAvatar';

interface HabitOrbitMapProps {
  tasks: OrbitTaskItem[];
  completed: number;
  total: number;
  onPress?: () => void;
}

export function HabitOrbitMap({ tasks, completed, total, onPress }: HabitOrbitMapProps) {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [activePlanetId, setActivePlanetId] = useState<number | null>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  // 星星共享脉动源，相位按 idx % 4 错开
  const starPulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(starPulseAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(starPulseAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [starPulseAnim]);

  // 打卡完成事件：高亮对应星球 1.5s
  useEffect(() => {
    const handler = (payload: { habitId?: string | number; taskId?: string | number }) => {
      const id = payload.taskId ?? payload.habitId;
      if (id == null) return;
      const numId = Number(id);
      const idx = tasks.findIndex((t) => t.id === numId || String(t.id) === String(id));
      if (idx < 0) return;
      setHighlightedId(numId);
      setTimeout(() => setHighlightedId(null), 1500);
    };
    eventBus.on(HabitEvents.COMPLETED, handler);
    return () => eventBus.off(HabitEvents.COMPLETED, handler);
  }, [tasks]);

  const displayTasks = useMemo(() => tasks.slice(0, MAX_TASKS), [tasks]);

  const planetPositions = useMemo(() => {
    if (containerSize.width === 0) return [];
    return calcPlanetPositions(containerSize.width, containerSize.height);
  }, [containerSize.width, containerSize.height]);

  if (displayTasks.length === 0) return null;

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  const handlePlanetPress = (taskId: number) => {
    setActivePlanetId((prev) => (prev === taskId ? null : taskId));
    onPress?.();
  };

  return (
    <View style={orbitStyles.outer}>
      <TouchableOpacity
        style={orbitStyles.container}
        activeOpacity={onPress ? 0.8 : 1}
        onPress={onPress}
        onLayout={handleLayout}
      >
        <View style={orbitStyles.orbitWrapper}>
          <View style={orbitStyles.skyLayer}>
            {NIGHT_SKY_STARS.map((star, idx) =>
              star.flicker ? (
                <Animated.View
                  key={idx}
                  style={[
                    orbitStyles.decorStar,
                    {
                      width: star.size,
                      height: star.size,
                      borderRadius: star.size / 2,
                      top: `${star.y * 100}%`,
                      left: `${star.x * 100}%`,
                      opacity: starPulseAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [
                          star.opacity * 0.5,
                          star.opacity * (0.6 + 0.4 * ((idx % 4) / 4)),
                        ],
                      }),
                      pointerEvents: 'none',
                    },
                  ]}
                />
              ) : (
                <View
                  key={idx}
                  style={[
                    orbitStyles.decorStar,
                    {
                      width: star.size,
                      height: star.size,
                      borderRadius: star.size / 2,
                      top: `${star.y * 100}%`,
                      left: `${star.x * 100}%`,
                      opacity: star.opacity,
                      pointerEvents: 'none',
                    },
                  ]}
                />
              ),
            )}
          </View>

          <Image
            source={require('@assets/images/orbit_bg.png')}
            style={[
              orbitStyles.orbitBg,
              containerSize.width > 0 && {
                left: (containerSize.width - 840) / 2,
                top: (containerSize.width - 840) / 2,
                transform: [{ scale: containerSize.width / 840 }],
              },
              { opacity: 0.85 },
            ]}
            resizeMode="contain"
          />

          {displayTasks.map((task, i) => {
            const pos = planetPositions[i];
            if (!pos) return null;
            return (
              <View
                key={task.id}
                style={[orbitStyles.planet, { top: pos.top, left: pos.left }]}
              >
                <PlanetDot
                  task={task}
                  colorIndex={i}
                  isActive={activePlanetId === task.id}
                  isHighlighted={highlightedId === task.id}
                  onActivate={() => handlePlanetPress(task.id)}
                  onPress={onPress}
                />
                <Text
                  style={[
                    orbitStyles.planetLabel,
                    task.checkInStatus === 'completed' && orbitStyles.planetLabelDone,
                  ]}
                  numberOfLines={1}
                >
                  {task.taskName}
                </Text>
              </View>
            );
          })}

          <View style={orbitStyles.centerDot}>
            <CenterAvatar />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}
