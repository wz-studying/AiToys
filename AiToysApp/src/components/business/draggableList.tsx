// @ts-nocheck
/**
 * @ts-nocheck
 * 拖拽排序列表
 *
 * 使用方法：
 * <DraggableList
 *   data={tasks}
 *   keyExtractor={(t) => String(t.id)}
 *   renderItem={(task) => <HabitCard task={task} />}
 *   onDragEnd={( reordered ) => sortTasks(reordered.map(t => t.id))}
 *   itemHeight={88}
 * />
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  LayoutChangeEvent,
} from 'react-native';
import {
  GestureDetector,
  Gesture,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

interface DraggableListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  onDragEnd: (data: T[]) => void;
  itemHeight: number;
  gap?: number;
}

export function DraggableList<T>({
  data,
  keyExtractor,
  renderItem,
  onDragEnd,
  itemHeight,
  gap = 0,
}: DraggableListProps<T>) {
  const rowHeight = itemHeight + gap;
  const totalH = data.length * rowHeight - gap;

  // 每个 item 的 translateY（正数=往下拖，负数=往上拖）
  const translates = useSharedValue<Record<string, number>>(
    Object.fromEntries(data.map((item) => [keyExtractor(item), 0])),
  );
  const dragKey = useSharedValue<string | null>(null);
  const dragOffset = useSharedValue(0);

  const syncPositions = useCallback(
    (from: number, to: number) => {
      'worklet';
      const key = keyExtractor(data[from]);
      const dir = to > from ? 1 : -1;
      for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
        const k = keyExtractor(data[i]);
        translates.value = {
          ...translates.value,
          [k]: k === key ? 0 : dir * rowHeight,
        };
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  );

  const commitOrder = useCallback(
    (from: number, to: number) => {
      const next = [...data];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onDragEnd(next);
    },
    [data, onDragEnd],
  );

  return (
    <View style={[styles.container, { height: totalH }]}>
      {data.map((item, index) => {
        const k = keyExtractor(item);
        return (
          <DraggableRow
            key={k}
            k={k}
            index={index}
            itemHeight={itemHeight}
            translates={translates}
            dragKey={dragKey}
            dragOffset={dragOffset}
            rowHeight={rowHeight}
            dataLength={data.length}
            keyExtractor={keyExtractor}
            onSync={syncPositions}
            onCommit={commitOrder}
          >
            {renderItem(item, index)}
          </DraggableRow>
        );
      })}
    </View>
  );
}

interface DraggableRowProps<T> {
  k: string;
  index: number;
  itemHeight: number;
  translates: Animated.SharedValue<Record<string, number>>;
  dragKey: Animated.SharedValue<string | null>;
  dragOffset: Animated.SharedValue<number>;
  rowHeight: number;
  dataLength: number;
  keyExtractor: (item: T) => string;
  onSync: (from: number, to: number) => void;
  onCommit: (from: number, to: number) => void;
  children: React.ReactNode;
}

function DraggableRow<T>({
  k,
  index,
  itemHeight,
  translates,
  dragKey,
  dragOffset,
  rowHeight,
  dataLength,
  keyExtractor,
  onSync,
  onCommit,
  children,
}: DraggableRowProps<T>) {
  const startY = useSharedValue(0);

  const pan = Gesture.Pan()
    .activateAfterLongPress(300)
    .onStart(() => {
      startY.value = index * rowHeight;
      dragKey.value = k;
      dragOffset.value = 0;
    })
    .onUpdate((e) => {
      dragOffset.value = e.translationY;
      const curY = startY.value + e.translationY;
      const newIndex = Math.max(0, Math.min(dataLength - 1, Math.round(curY / rowHeight)));
      if (newIndex !== index) {
        onSync(index, newIndex);
        startY.value = newIndex * rowHeight;
        dragOffset.value = 0;
      }
    })
    .onEnd(() => {
      const curIndex = Math.max(0, Math.min(dataLength - 1, Math.round(startY.value / rowHeight)));
      dragKey.value = null;
      dragOffset.value = 0;
      startY.value = 0;
      runOnJS(onCommit)(index, curIndex);
    });

  const animatedStyle = useAnimatedStyle(() => {
    const isDragging = dragKey.value === k;
    const baseY = index * rowHeight;

    if (isDragging) {
      return {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 999,
        transform: [
          { translateY: startY.value + dragOffset.value },
          { scale: 1.03 },
        ],
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
      };
    }

    const dy = translates.value[k] ?? 0;
    return {
      position: 'absolute',
      top: baseY,
      left: 0,
      right: 0,
      zIndex: 0,
      transform: [
        { translateY: withSpring(dy, { damping: 18, stiffness: 200 }) },
        { scale: 1 },
      ],
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ height: itemHeight }, animatedStyle]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
});
