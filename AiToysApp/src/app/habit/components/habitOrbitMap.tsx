/**
 * HabitOrbitMap
 *
 * 习惯轨道星图 — 预览图风格核心视觉组件
 *
 * 架构（2026-08-05 重构）：
 * - 底层（①）：orbit_bg.png 透明PNG轨道底图，仅作三层虚线装饰
 * - 中层（②）：星球组件 position: absolute，极坐标计算位置，shadow 外发光
 * - 顶层（③）：中心模块叠加在最上方
 *
 * 布局算法：
 * - 轨道容器 aspectRatio:1，orbitRadius 定义最外圈轨道半径
 * - 6个星球均匀分布在圆周上，每 60° 一个（从顶部 0° 开始顺时针）
 * - 用三角函数 cos/sin 动态计算 top/left，不依赖硬编码百分比
 * - 优势：任意容器尺寸下星球几何上永远吸附在最外圈虚线上
 *
 * 用法：
 *   <HabitOrbitMap tasks={tasks} completed={3} total={5} onPress={goHabits} />
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, LayoutChangeEvent, Animated, Easing, Platform } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { spacing, radius, fontWeight } from '@/styles/designTokens';
import { eventBus, HabitEvents } from '@/utils/eventBusUtils';

// ============ 布局常量 ============
const MAX_TASKS = 5;      // 最多显示 5 颗星
const PLANET_SIZE = 56;   // 星球直径 px（放大后更饱满）
const CENTER_AVATAR_SIZE = 84; // 中心头像直径 px（继续放大，本体为视觉核心）

// ============ 夜空随机星星生成（seed-fixed 避免每次渲染位置漂移）============
// Mulberry32 PRNG：固定种子，保证 60 颗星每次刷新位置/大小/透明度一致
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 60 颗星：10 大 + 20 中 + 30 小，边缘留白 5% 避免溢出到标题/卡片区域
// flicker 标志：前 12 颗有微弱闪烁（其余纯静态）
const NIGHT_SKY_STARS = (() => {
  const rand = mulberry32(20260806);
  const stars: Array<{ x: number; y: number; size: number; opacity: number; flicker: boolean }> = [];
  const EDGE = 0.05; // 边缘留白
  const push = (count: number, sizeBase: number, sizeRange: number, opBase: number, opRange: number, flickerChance: number) => {
    for (let i = 0; i < count; i++) {
      stars.push({
        x: EDGE + rand() * (1 - EDGE * 2),
        y: EDGE + rand() * (1 - EDGE * 2),
        size: sizeBase + rand() * sizeRange,
        opacity: opBase + rand() * opRange,
        flicker: rand() < flickerChance && stars.filter((s) => s.flicker).length < 12,
      });
    }
  };
  push(10, 2.4, 0.8, 0.55, 0.25, 0.5);  // 大星（近处，较亮，闪烁率较高）
  push(20, 1.6, 0.6, 0.4,  0.30, 0.25); // 中星
  push(30, 0.7, 0.5, 0.30, 0.40, 0.10); // 小星（远处，昏暗，闪烁率最低）
  return stars;
})();

// ============ 星球颜色方案 ============
const PLANET_COLORS = [
  '#FF8A65', // 0 - 橙
  '#4FC3F7', // 1 - 蓝
  '#AED581', // 2 - 绿
  '#FFD54F', // 3 - 黄
  '#F06292', // 4 - 粉
];

// ============ 极坐标布局函数 ============
// 6个星球均匀分布，每 60° 一个，从顶部 (angle=0) 顺时针排列
// orbitRadius: 最外圈轨道半径（相对于容器尺寸的比例，默认 0.4）
function calcPlanetPositions(
  containerWidth: number,
  containerHeight: number,
  orbitRadiusRatio = 0.7
) {
  const centerX = containerWidth / 2;
  const centerY = containerHeight / 2;
  const orbitRadius = Math.min(centerX, centerY) * orbitRadiusRatio;

  return Array.from({ length: 6 }, (_, i) => {
    // 第一个星球在顶部 (angle=0)，顺时针每 60° 一个
    const angleDeg = i * 60;
    const angleRad = (angleDeg - 90) * (Math.PI / 180); // -90° 让 0° 从顶部开始

    const offsetX = orbitRadius * Math.cos(angleRad);
    const offsetY = orbitRadius * Math.sin(angleRad);

    return {
      top: centerY + offsetY - PLANET_SIZE / 2,
      left: centerX + offsetX - PLANET_SIZE / 2,
    };
  });
}

// ============ 类型定义 ============
interface TaskItem {
  id: number;
  taskName: string;
  icon?: string;
  checkInStatus: 'completed' | 'pending' | 'missed';
}

interface Props {
  tasks: TaskItem[];
  completed: number;
  total: number;
  onPress?: () => void;
}

// ============ 子组件：星球圆点（光晕在底层，星球本体完全不透明，支持hover/点击放大）============
function PlanetDot({ task, colorIndex, isActive, isHighlighted, onActivate, onPress }: { task: TaskItem; colorIndex: number; isActive?: boolean; isHighlighted?: boolean; onActivate?: () => void; onPress?: () => void }) {
  const isDone = task.checkInStatus === 'completed';
  const color = PLANET_COLORS[colorIndex % PLANET_COLORS.length];

  // 呼吸光晕动画（已完成：动态金光 2000ms；未完成：静态淡紫）
  const glowAnim = useRef(new Animated.Value(isDone ? 0.55 : 0.22)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  // hover/press 本体放大动画
  const hoverAnim = useRef(new Animated.Value(1)).current;
  // 打卡完成高亮：额外金色脉冲环
  const highlightAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isDone) {
      // 已完成星球：暖金色呼吸脉动，2000ms 周期
      const glowLoop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(glowAnim, {
              toValue: 0.78,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: !isWeb,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1.1,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: !isWeb,
            }),
          ]),
          Animated.parallel([
            Animated.timing(glowAnim, {
              toValue: 0.55,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: !isWeb,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: !isWeb,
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
    } else {
      // 未完成星球：静态淡紫色弥散光晕
      glowAnim.setValue(0.22);
      scaleAnim.setValue(1);
    }
  }, [isDone, glowAnim, scaleAnim]);

  // hover/press 动画控制（光晕不跟随，只本体放大）
  useEffect(() => {
    Animated.timing(hoverAnim, {
      toValue: isActive ? 1.15 : 1,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: !isWeb,
    }).start();
  }, [isActive, hoverAnim]);

  // 打卡完成高亮：额外金色脉冲环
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
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(highlightAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      highlightAnim.setValue(0);
    };
  }, [isHighlighted, highlightAnim]);

  const handlePress = () => {
    if (onActivate) {
      onActivate();
    }
    if (onPress) {
      onPress();
    }
  };

  // 点击时触发放大动画
  const handlePressIn = () => {
    Animated.timing(hoverAnim, {
      toValue: 1.15,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  // 点击结束时恢复（除非是激活状态）
  const handlePressOut = () => {
    if (!isActive) {
      Animated.timing(hoverAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  };

  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';
  // 已完成态金色辉光：增强版（视觉升级）shadowRadius 24→30 / opacity 0.65→0.80
  const glowColorIOS = isDone ? '#ffd362' : '#8b7dff';
  const glowOpacityIOS = isDone ? 0.80 : 0.35;   // 0.65 → 0.80，更"耀眼"
  const glowRadiusIOS = isDone ? 30 : 22;       // 24 → 30，光圈更大更弥散
  // Android: elevation 16→24，与 iOS 增强同步
  const glowColorAndroid = isDone ? '#ffd362' : '#8b7dff';
  const glowOpacityAndroid = isDone ? 0.55 : 0.18;

  return (
    <View style={planetStyles.dotWrapper}>
      {/* ===== Web: 柔和弥散光晕（CSS box-shadow，web调试专用） ===== */}
      {isWeb && (
        <Animated.View
          style={[
            planetStyles.glowLayer,
            {
              backgroundColor: isDone ? '#ffc838' : '#989cff',
              opacity: glowAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />
      )}
      {/* ===== iOS: 原生 shadow 外发光 ===== */}
      {isIOS && (
        <Animated.View
          style={[
            planetStyles.glowLayer,
            {
              backgroundColor: isDone ? '#ffc838' : '#989cff',
              shadowColor: glowColorIOS,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: glowOpacityIOS,
              shadowRadius: glowRadiusIOS,
              opacity: glowAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        />
      )}
      {/* ===== 高亮脉冲环（打卡完成瞬间触发）：双环涟漪效果 ===== */}
      {isHighlighted && (
        <>
          {/* 内环：实心金色，紧贴星球边缘 */}
          <Animated.View
            style={[
              planetStyles.highlightRing,
              {
                borderColor: '#FFD700',
                borderWidth: 3,
                opacity: highlightAnim,
                transform: [{ scale: highlightAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
              },
            ]}
            pointerEvents="none"
          />
          {/* 外环：淡黄半透明，延迟 200ms 触发形成涟漪 */}
          <Animated.View
            style={[
              planetStyles.highlightRing,
              {
                borderColor: '#FFE680',
                borderWidth: 2,
                opacity: highlightAnim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.6, 0] }),
                transform: [
                  {
                    scale: highlightAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 2.2],
                    }),
                  },
                ],
              },
            ]}
            pointerEvents="none"
          />
        </>
      )}
      {/* ===== +1 飞升文字（打卡完成瞬间，从星球顶部浮出）===== */}
      {isHighlighted && (
        <Animated.Text
          style={[
            planetStyles.plusOneFloat,
            {
              opacity: highlightAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [
                {
                  translateY: highlightAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -36] }),
                },
                {
                  scale: highlightAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.2, 0.9] }),
                },
              ],
            },
          ]}
          pointerEvents="none"
        >
          +1 ✨
        </Animated.Text>
      )}
      {/* ===== Android: 底层半透明圆形模拟光晕（无 shadow，1.22倍放大） ===== */}
      {Platform.OS === 'android' && (
        <>
          <View
            style={[
              planetStyles.glowLayerAndroid,
              {
                backgroundColor: glowColorAndroid,
                opacity: glowOpacityAndroid,
                elevation: 24,
              },
            ]}
          />
          <Animated.View
            style={[
              planetStyles.glowLayer,
              {
                backgroundColor: isDone ? '#ffc838' : '#989cff',
                opacity: glowAnim,
                transform: [{ scale: scaleAnim }],
                elevation: 24,
              },
            ]}
          />
        </>
      )}
      {/* 上层：完全不透明的星球本体，支持hover放大 */}
      <View
        style={[
          planetStyles.dot,
          {
            backgroundColor: isDone ? '#ffc838' : '#7c84f0',
            transform: [{ scale: hoverAnim }],
          },
        ]}
        {...(({
          onMouseEnter: () => {
            Animated.timing(hoverAnim, {
              toValue: 1.15,
              duration: 200,
              easing: Easing.out(Easing.ease),
              useNativeDriver: Platform.OS !== 'web',
            }).start();
          },
          onMouseLeave: () => {
            if (!isActive) {
              Animated.timing(hoverAnim, {
                toValue: 1,
                duration: 200,
                easing: Easing.out(Easing.ease),
                useNativeDriver: Platform.OS !== 'web',
              }).start();
            }
          },
        } as any))}
      >
        <TouchableOpacity
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
        >
          <Text style={planetStyles.dotIcon}>
            {isDone ? '✨' : (task.icon ?? '🌙')}
          </Text>
          {/* 已完成：右下角绿色小圆对勾 */}
          {isDone && (
            <View style={planetStyles.checkBadge}>
              <Text style={planetStyles.checkIcon}>✓</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============ 子组件：中心头像（光晕在底层，头像本体完全不透明）============
function CenterAvatar({ completed, total }: { completed: number; total: number }) {
  // 蓝紫弥散光晕动画，2900ms 周期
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
      {/* 底层：独立光晕层（蓝紫弥散柔光，与头像同心） */}
      <Animated.View
        style={[
          orbitStyles.centerGlowLayer,
          {
            shadowColor: '#818CF8',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: glowAnim,
            shadowRadius: 16,
            opacity: glowAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      />
      {/* 外圈：淡淡径向辉光（仅 Native 端渲染，Web 端已通过 boxShadow 实现） */}
      {Platform.OS !== 'web' && (
        <View style={orbitStyles.centerHaloRing} pointerEvents="none" />
      )}
      {/* 上层：完全不透明的中心头像 */}
      <View style={orbitStyles.centerAvatar}>
        {/* ===== 底层：SVG 浅蓝‑淡紫渐变底色（与参考样图中心圆盘配色对齐） ===== */}
        <Svg
          width={CENTER_AVATAR_SIZE}
          height={CENTER_AVATAR_SIZE}
          style={orbitStyles.centerAvatarGradient}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id="centerAvatarGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#BAE6FD" stopOpacity="1" />
              <Stop offset="1" stopColor="#C4B5FD" stopOpacity="1" />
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

// ============ 主组件 ============
export function HabitOrbitMap({ tasks, completed, total, onPress }: Props) {
  if (tasks.length === 0) return null;

  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [activePlanetId, setActivePlanetId] = useState<number | null>(null);
  /** 打卡完成的星球短暂高亮标记（eventBus 驱动） */
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  // 星星全局脉动源（0..1 之间循环，phase 由 (idx % 4) / 4 错开）
  const starPulseAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(starPulseAnim, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(starPulseAnim, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [starPulseAnim]);

  // 监听打卡完成事件：高亮对应星球 1.5 秒后自动消失
  useEffect(() => {
    const handler = (payload: { habitId?: string | number; taskId?: string | number }) => {
      const id = payload.taskId ?? payload.habitId;
      if (id == null) return;
      const numId = Number(id);
      // 找到匹配的星球 index
      const idx = tasks.findIndex((t) => t.id === numId || String(t.id) === String(id));
      if (idx < 0) return;
      setHighlightedId(numId);
      setTimeout(() => setHighlightedId(null), 1500);
    };
    eventBus.on(HabitEvents.COMPLETED, handler);
    return () => eventBus.off(HabitEvents.COMPLETED, handler);
  }, [tasks]);

  // 最多显示 MAX_TASKS 颗星，超出部分截断
  const displayTasks = tasks.slice(0, MAX_TASKS);

  // 极坐标计算：容器尺寸确定后动态生成星球位置
  const planetPositions = useMemo(() => {
    if (containerSize.width === 0) return [];
    return calcPlanetPositions(containerSize.width, containerSize.height);
  }, [containerSize.width, containerSize.height]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  // 星球点击处理：切换激活状态
  const handlePlanetPress = (taskId: number) => {
    setActivePlanetId(prev => prev === taskId ? null : taskId);
    if (onPress) {
      onPress();
    }
  };

  return (
    <View style={orbitStyles.outer}>
      <TouchableOpacity
        style={orbitStyles.container}
        activeOpacity={onPress ? 0.8 : 1}
        onPress={onPress}
        onLayout={handleLayout}
      >
        {/* ============ 轨道包裹层：overflow hidden 防止星球溢出 ============ */}
        <View style={orbitStyles.orbitWrapper}>
          {/* ============ atmosphereGradient（临时注释 2026-08-06：排除 zIndex:-1 干扰，验证星空层修复效果）============ */}
          {/* {Platform.OS === 'web' && (
            <View
              style={[
                orbitStyles.atmosphereGradient,
                {
                  background: 'radial-gradient(circle at 50% 36%, rgba(100,120,190,0.12), transparent 78%)',
                },
              ]}
            />
          )} */}

          {/* ============ 独立星空层容器（RN Web 兼容性修复：避免 zIndex:-2 与 Image 同父容器相互遮挡）============ */}
          <View style={orbitStyles.skyLayer}>
            {/* ============ 背景夜空星星（60 颗，seed-fixed 随机分布；带 flicker 标志的星共享全局脉动，phase 由 (idx % 4) / 4 错开）============ */}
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
                    },
                  ]}
                  pointerEvents="none"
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
                    },
                  ]}
                  pointerEvents="none"
                />
              ),
            )}
          </View>

          {/* ============ 底层：透明PNG轨道底图（840×840 原生像素，禁止压缩）============ */}
          <Image
            source={require('@assets/images/orbit_bg.png')}
            style={[
              orbitStyles.orbitBg,
              // 按父容器实际宽度等比缩放（保持原生 840 分辨率），并让缩放后相对父容器居中
              containerSize.width > 0 && {
                left: (containerSize.width - 840) / 2,
                top: (containerSize.width - 840) / 2,
                transform: [{ scale: containerSize.width / 840 }],
              },
              // 提升轨道不透明度：0.55 → 0.85 增强轨道线可见度，降低对下层星星的亮度压制
              { opacity: 0.85 },
            ]}
            resizeMode="contain"
          />

          {/* ============ 中层：星球组件（极坐标动态定位，支持hover/点击放大）============ */}
          {displayTasks.map((task, i) => {
            const pos = planetPositions[i];
            if (!pos) return null;
            return (
              <View
                key={task.id}
                style={[
                  orbitStyles.planet,
                  {
                    top: pos.top,
                    left: pos.left,
                  },
                ]}
              >
                <PlanetDot
                  task={task}
                  colorIndex={i}
                  isActive={activePlanetId === task.id}
                  isHighlighted={highlightedId === task.id}
                  onActivate={() => handlePlanetPress(task.id as number)}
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

          {/* ============ 顶层：中心头像（呼吸光晕+儿童头像）============ */}
          <View style={orbitStyles.centerDot}>
            <CenterAvatar completed={completed} total={total} />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}
// ============ 样式 ============
const planetStyles = StyleSheet.create({
  // 星球外层包裹（⚠️ 移除 overflow:hidden，否则裁剪 shadow 外发光）
  dotWrapper: {
    width: PLANET_SIZE,
    height: PLANET_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  // +1 ✨ 飞升文字（绝对定位在星球顶部上方，不阻挡点击）
  plusOneFloat: {
    position: 'absolute',
    top: -12,
    fontSize: 18,
    fontWeight: '800',
    color: '#FFD700',
    // 文字描边：在深色背景下更醒目
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    letterSpacing: 0.5,
  },
  // 底层光晕层（扩大超出范围，增强弥散效果）
  glowLayer: {
    position: 'absolute',
    width: PLANET_SIZE + 14,
    height: PLANET_SIZE + 14,
    borderRadius: (PLANET_SIZE + 14) / 2,
    top: -7,
    left: -7,
  },
  // 安卓端模拟光晕圆形View（与glowLayer同尺寸，配合elevation发光）
  glowLayerAndroid: {
    position: 'absolute',
    width: PLANET_SIZE + 14,
    height: PLANET_SIZE + 14,
    borderRadius: (PLANET_SIZE + 14) / 2,
    top: -7,
    left: -7,
  },
  // 打卡完成高亮脉冲环
  highlightRing: {
    position: 'absolute',
    width: PLANET_SIZE + 20,
    height: PLANET_SIZE + 20,
    borderRadius: (PLANET_SIZE + 20) / 2,
    top: -10,
    left: -10,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  // 星球本体（完全不透明，视觉主体）
  dot: {
    width: PLANET_SIZE,
    height: PLANET_SIZE,
    borderRadius: PLANET_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: '#7c84f0',
    borderColor: 'transparent',
  },
  dotIcon: {
    fontSize: 32,
  },
  // 对勾徽章（右下角）
  checkBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    fontSize: 8,
    color: '#FFFFFF',
  },
});

const orbitStyles = StyleSheet.create({
  // 外层包裹：仅维持 margin 外边距，轨道直接浮在主背景上
  outer: {
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    marginBottom: -spacing.xs,
  },

  // 容器：保持正方形轨道区，P0 修复：移除 overflow:hidden 防止裁切星球辉光/轨道
  container: {
    aspectRatio: 1,
    width: '100%',
    overflow: 'visible',
  },

  // 底层轨道背景图：恢复 PNG 原生像素 840×840，禁止压缩像素；屏幕适配交由父容器 scale
  // 移除 zIndex:-1：依赖 DOM 顺序与独立 skyLayer 容器规避 RN Web Image 遮挡 bug
  orbitBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 840,
    height: 840,
    opacity: 0.55,
  },

  // 独立星空层容器：position:relative 撑开 stacking context，星星不再需要负 zIndex
  // absoluteFillObject 铺满父 orbitWrapper；overflow 继承 visible（不裁切）
  // isolation:'isolate' 创建独立堆叠上下文，根除 RN-Web 兄弟节点遮挡 bug
  skyLayer: {
    position: 'absolute',
    ...(StyleSheet as any).absoluteFillObject,
    isolation: 'isolate',
  },

  // 背景星空细节（大中小三档，通过 star.opacity 控制远近）
  decorStar: {
    position: 'absolute',
  },

  // Web 专属：底层环境光渐变层（仅 web 渲染）
  atmosphereGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    // radial-gradient 内联样式无法直接用 StyleSheet 实现，改用 Web 专属样式对象
    // 这里保持 backgroundColor 兜底，实际渐变由 JSX 层通过 style 数组注入
    backgroundColor: 'rgba(90,110,170,0.10)',
    zIndex: -1,
  },

  // 轨道包裹层：跟随容器，P0 修复：overflow visible 防止裁切辉光与轨道
  orbitWrapper: {
    position: 'relative',
    ...(StyleSheet as any).absoluteFillObject,
    overflow: 'visible',
    paddingBottom: spacing.xl,
  },

  // 星球容器：极坐标绝对定位（top/left 由 calcPlanetPositions 精确计算）
  planet: {
    position: 'absolute',
    alignItems: 'center',
  },

  // 星球标签（未完成：冷调亮白；已完成：暖黄色）
  planetLabel: {
    fontSize: 9,
    color: '#f3f5fd',
    textAlign: 'center',
    marginTop: 2,
    width: 56,
    fontWeight: '600',
  },
  planetLabelDone: {
    color: '#FFD54F',
    fontWeight: fontWeight.semibold,
  },

  // 中心模块包裹（尺寸等于头像本体，确保光晕同心）
  centerDot: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    top: '50%',
    left: '50%',
    marginTop: -CENTER_AVATAR_SIZE / 2,
    marginLeft: -CENTER_AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 中心头像容器（尺寸等于头像本体，确保光晕同心）
  centerWrapper: {
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 底层光晕层（超出头像本体，与本体完全同心，外圈辉光增强）
  centerGlowLayer: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE + 28,
    height: CENTER_AVATAR_SIZE + 28,
    borderRadius: (CENTER_AVATAR_SIZE + 28) / 2,
    top: -14,
    left: -14,
    backgroundColor: 'rgba(129,140,248,0.45)',
    // Web 专属：box-shadow 模拟外圈径向辉光（淡蓝紫 → 透明）
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 0 24px 6px rgba(129,140,248,0.45), 0 0 56px 12px rgba(99,102,241,0.30)',
        } as any)
      : {}),
  },
  // 外圈径向辉光（Native 备用：放大的半透明圆环，模拟弥散光晕）
  centerHaloRing: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE + 56,
    height: CENTER_AVATAR_SIZE + 56,
    borderRadius: (CENTER_AVATAR_SIZE + 56) / 2,
    top: -28,
    left: -28,
    backgroundColor: 'rgba(99,102,241,0.18)',
  },
  // 头像圆圈（背景透明，由内部 SVG 渐变填充；emoji 居中浮在最上层）
  centerAvatar: {
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    borderRadius: CENTER_AVATAR_SIZE / 2,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(165,180,252,0.4)',
  },
  // SVG 渐变底层（铺满整个头像圆，与 centerAvatar 同心）
  centerAvatarGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  centerAvatarEmoji: {
    fontSize: 42,
  },
});
