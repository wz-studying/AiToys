import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Text, TouchableOpacity, View } from 'react-native';
import { SkeletonList } from '@/components/common/skeleton';
import type { TodayTask } from '@/api/habitApi';
import { gold } from '@/styles/decorTokens';
import { useHomeStyles } from '../styles';

interface Props {
  loading: boolean;
  allDone: boolean;
  todoHabits: TodayTask[];
  total: number;
  remindedId: string | null;
  onRemind: (taskId: string, taskName: string) => void;
  onGoHabits: () => void;
}

export function TodoSection({
  loading,
  allDone,
  todoHabits,
  total,
  remindedId,
  onRemind,
  onGoHabits,
}: Props) {
  const styles = useHomeStyles();
  // 默认只展开 1 条
  const [expanded, setExpanded] = useState(false);

  const celebrateScale = useRef(new Animated.Value(0.96)).current;
  const celebrateGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!allDone) {
      celebrateScale.setValue(0.96);
      celebrateGlow.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(celebrateScale, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(celebrateGlow, { toValue: 1, duration: 1400, useNativeDriver: false }),
        Animated.timing(celebrateGlow, { toValue: 0, duration: 1400, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [allDone, celebrateScale, celebrateGlow]);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>✨ 今天的小惊喜</Text>
      <View style={styles.sectionCard}>
        {loading && todoHabits.length === 0 ? (
          <SkeletonList rows={2} rowHeight={56} spacing={10} />
        ) : allDone ? (
          <Animated.View
            style={[
              styles.celebrateCard,
              {
                borderColor: celebrateGlow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [gold.bright, gold.warm],
                }),
                transform: [{ scale: celebrateScale }],
              },
            ]}
          >
            <Text style={styles.celebrateEmoji}>🎉✨🎉</Text>
            <Text style={styles.celebrateTitle}>今天的小惊喜都完成啦！小明真棒！</Text>
            <Text style={styles.celebrateSub}>我们做时间的小主人，明天继续 ✨</Text>
          </Animated.View>
        ) : todoHabits.length === 0 ? (
          <View style={styles.emptyTodo}>
            <Text style={styles.emptyTodoEmoji}>🧸</Text>
            <Text style={styles.emptyTodoText}>
              {total === 0
                ? '小智还不知道小明喜欢什么，来定个第一个小目标吧！'
                : '今天太棒了，所有小惊喜都拆完啦！'}
            </Text>
          </View>
        ) : (
          <>
            {todoHabits
              .slice(0, expanded ? todoHabits.length : 1)
              .map((t) => {
                const taskIdStr = String(t.id);
                const isReminded = remindedId === taskIdStr;
                return (
                  <View key={t.id} style={styles.todoRow}>
                    <Text style={styles.todoIcon}>{t.icon ?? '📌'}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.todoTitle} numberOfLines={1}>
                        {t.taskName}
                      </Text>
                      <Text style={styles.todoTime}>⏰ {t.remindTime}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.todoRemindBtn, isReminded && styles.todoRemindBtnActive]}
                      onPress={() => onRemind(taskIdStr, t.taskName)}
                      activeOpacity={0.7}
                      disabled={isReminded}
                    >
                      <Text
                        style={[
                          styles.todoRemindBtnText,
                          isReminded && styles.todoRemindBtnTextActive,
                        ]}
                      >
                        {isReminded ? '⏰ 已提醒' : '💬 让小智去说'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            {todoHabits.length > 1 && (
              <TouchableOpacity
                style={styles.expandBtn}
                onPress={() => setExpanded((v) => !v)}
                activeOpacity={0.7}
              >
                <Text style={styles.expandText}>
                  {expanded ? '收起' : `展开 ${todoHabits.length - 1} 项 →`}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {!loading && !allDone && (
          <TouchableOpacity style={styles.viewMoreBtn} onPress={onGoHabits} activeOpacity={0.7}>
            <Text style={styles.viewMoreText}>去习惯 Tab 看看 ›</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
