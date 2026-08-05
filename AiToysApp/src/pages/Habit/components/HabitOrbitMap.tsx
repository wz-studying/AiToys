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

import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, LayoutChangeEvent } from 'react-native';
import { spacing, radius, fontWeight } from '@/styles/designTokens';

// ============ 布局常量 ============
const MAX_TASKS = 5;      // 最多显示 5 颗星
const PLANET_SIZE = 48;   // 星球直径 px
const CENTER_DOT_SIZE = 90; // 中心模块直径 px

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

// ============ 子组件：星球圆点 ============
function PlanetDot({ task, colorIndex }: { task: TaskItem; colorIndex: number }) {
  const isDone = task.checkInStatus === 'completed';
  const color = PLANET_COLORS[colorIndex % PLANET_COLORS.length];

  return (
    <View
      style={[
        planetStyles.dot,
        {
          backgroundColor: isDone ? color : '#334155',
          borderColor: isDone ? '#FFD700' : '#475569',
        },
      ]}
    >
      <Text style={planetStyles.dotIcon}>
        {isDone ? '✨' : (task.icon ?? '🌙')}
      </Text>
    </View>
  );
}

// ============ 主组件 ============
export function HabitOrbitMap({ tasks, completed, total, onPress }: Props) {
  if (tasks.length === 0) return null;

  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // 最多显示 MAX_TASKS 颗星，超出部分截断
  const displayTasks = tasks.slice(0, MAX_TASKS);
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const allDone = completed >= total;

  // 极坐标计算：容器尺寸确定后动态生成星球位置
  const planetPositions = useMemo(() => {
    if (containerSize.width === 0) return [];
    return calcPlanetPositions(containerSize.width, containerSize.height);
  }, [containerSize.width, containerSize.height]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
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
          {/* ============ 底层：透明PNG轨道底图（仅三层虚线装饰）============ */}
          <Image
            source={require('@assets/images/orbit_bg.png')}
            style={orbitStyles.orbitBg}
            resizeMode="contain"
          />

          {/* ============ 中层：星球组件（极坐标动态定位）============ */}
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
                <PlanetDot task={task} colorIndex={i} />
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

          {/* ============ 顶层：中心模块（居中叠加）============ */}
          <View style={orbitStyles.centerDot}>
            <Text style={orbitStyles.centerNumber}>
              {completed}
              <Text style={orbitStyles.centerTotal}> /{total}</Text>
            </Text>
            <Text style={orbitStyles.centerLabel}>
              {allDone ? '全部完成' : '完成'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* ============ 底部文字：在卡片外部下方 ============ */}
      <View style={orbitStyles.bottomBar}>
        <View style={orbitStyles.progressTrack}>
          <View
            style={[
              orbitStyles.progressFill,
              { width: `${percent}%` },
              allDone && orbitStyles.progressFillFull,
            ]}
          />
        </View>
        <Text style={orbitStyles.progressHint}>
          {allDone
            ? '🎉 今日星球全部点亮！'
            : `还有 ${total - completed} 颗星球等待点亮`}
        </Text>
      </View>
    </View>
  );
}

// ============ 样式 ============
const planetStyles = StyleSheet.create({
  dot: {
    width: PLANET_SIZE,
    height: PLANET_SIZE,
    borderRadius: PLANET_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    // 外发光：shadow 可轻微压盖底层虚线轨道
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  dotIcon: {
    fontSize: 22,
  },
});

const orbitStyles = StyleSheet.create({
  // 外层包裹：卡片样式在此（柔和深色底）
  outer: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: '#1E293B',
    borderRadius: radius.largeCard,
    padding: spacing.md,
    ...shadow.light,
  },

  // 容器：保持正方形轨道区，移除了 card 样式
  container: {
    aspectRatio: 1,
    width: '100%',
    overflow: 'hidden',
  },

  // 底层轨道背景图：铺满整个轨道区
  orbitBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },

  // 轨道包裹层：跟随容器 + overflow hidden
  orbitWrapper: {
    position: 'relative',
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    paddingBottom: spacing.xl,
  },

  // 星球容器：极坐标绝对定位（top/left 由 calcPlanetPositions 精确计算）
  planet: {
    position: 'absolute',
    alignItems: 'center',
  },

  // 星球标签
  planetLabel: {
    fontSize: 9,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 2,
    width: 56,
  },
  planetLabelDone: {
    color: '#F1F5F9',
    fontWeight: fontWeight.semibold,
  },

  // 中心模块：居中叠加
  centerDot: {
    position: 'absolute',
    width: CENTER_DOT_SIZE,
    height: CENTER_DOT_SIZE,
    borderRadius: CENTER_DOT_SIZE / 2,
    backgroundColor: '#0F172A',
    top: '50%',
    left: '50%',
    marginTop: -CENTER_DOT_SIZE / 2,
    marginLeft: -CENTER_DOT_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  centerNumber: {
    fontSize: 26,
    fontWeight: fontWeight.bold,
    color: '#FFD700',
    lineHeight: 30,
  },
  centerTotal: {
    fontSize: 16,
    fontWeight: fontWeight.medium,
    color: '#94A3B8',
  },
  centerLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },

  // 底部文字区：在卡片下方，正常流
  bottomBar: {
    marginTop: spacing.sm,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF8A65',
    borderRadius: 2,
  },
  progressFillFull: {
    backgroundColor: '#FFD700',
  },
  progressHint: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
