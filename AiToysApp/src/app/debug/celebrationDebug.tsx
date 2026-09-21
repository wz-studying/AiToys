/**
 * 庆祝动画测试入口
 *
 * 模拟小智端发送"习惯完成"事件，触发 CelebrationHost 弹出庆祝弹窗。
 *
 * 默认隐藏入口：开发模式或带 ?debug=1 时显示；否则需长按 Logo 3 次解锁。
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import {
  eventBus,
  HabitEvents,
  type HabitCompletedPayload,
} from '@/utils/eventBusUtils';

const PRESETS: Array<Omit<HabitCompletedPayload, 'finishedAt'>> = [
  { habitName: '刷牙', habitIcon: '🪥', childName: '小宝', streak: 7, points: 10 },
  { habitName: '起床打卡', habitIcon: '🛏️', childName: '小宝', streak: 3, points: 10 },
  { habitName: '阅读时间', habitIcon: '📚', childName: '小宝', streak: 5, points: 15 },
  { habitName: '整理玩具', habitIcon: '🧸', childName: '小宝', streak: 1, points: 5 },
  { habitName: '睡前故事', habitIcon: '📖', childName: '小宝', streak: 14, points: 10 },
];

const SECRET_TAP_COUNT = 3;
const SECRET_TAP_WINDOW_MS = 1500;

export default function CelebrationDebugScreen() {
  const [unlocked, setUnlocked] = useState(__DEV__);
  const tapTimestamps = useRef<number[]>([]);

  // 长按 Logo 3 次解锁
  const handleLogoPress = useCallback(() => {
    const now = Date.now();
    tapTimestamps.current = [
      ...tapTimestamps.current.filter(t => now - t < SECRET_TAP_WINDOW_MS),
      now,
    ];
    if (tapTimestamps.current.length >= SECRET_TAP_COUNT) {
      tapTimestamps.current = [];
      setUnlocked(true);
      Alert.alert('已解锁', '测试面板已开启');
    }
  }, []);

  // 触发单个庆祝
  const fireOne = useCallback((preset: Omit<HabitCompletedPayload, 'finishedAt'>) => {
    eventBus.emit(HabitEvents.COMPLETED, {
      ...preset,
      finishedAt: new Date().toISOString(),
    });
  }, []);

  // 触发连续 3 次（验证队列）
  const fireQueue = useCallback(() => {
    setTimeout(() => fireOne(PRESETS[0]), 0);
    setTimeout(() => fireOne(PRESETS[1]), 200);
    setTimeout(() => fireOne(PRESETS[2]), 400);
  }, [fireOne]);

  // 自定义触发
  const fireCustom = useCallback(() => {
    Alert.prompt?.(
      '自定义触发',
      '输入"孩子名, 习惯名"',
      (text?: string) => {
        if (!text) return;
        const [childName, habitName] = text.split(/[,，]/).map(s => s.trim());
        if (!childName || !habitName) {
          Alert.alert('格式错误', '示例：小宝, 刷牙');
          return;
        }
        fireOne({ childName, habitName, habitIcon: '✨', streak: 1, points: 5 });
      }
    );
  }, [fireOne]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Logo + 长按解锁 */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleLogoPress}
          style={styles.logoBlock}
        >
          <Text style={styles.logoEmoji}>🎉</Text>
          <Text style={styles.logoTitle}>庆祝动画测试面板</Text>
          <Text style={styles.logoSubtitle}>
            {unlocked ? '已解锁，点击下方按钮模拟事件' : '长按 Logo 3 次解锁测试'}
          </Text>
        </TouchableOpacity>

        {unlocked && (
          <>
            {/* 预设按钮组 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>快速触发</Text>
              {PRESETS.map((p, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.presetBtn}
                  activeOpacity={0.7}
                  onPress={() => fireOne(p)}
                >
                  <Text style={styles.presetIcon}>{p.habitIcon}</Text>
                  <View style={styles.presetInfo}>
                    <Text style={styles.presetTitle}>
                      {p.childName} 完成《{p.habitName}》
                    </Text>
                    <Text style={styles.presetMeta}>
                      连续 {p.streak} 天 · +{p.points} 分
                    </Text>
                  </View>
                  <Text style={styles.presetArrow}>›</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 测试用例 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>特殊测试</Text>

              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnPrimary]}
                activeOpacity={0.8}
                onPress={fireQueue}
              >
                <Text style={styles.actionBtnIcon}>🔁</Text>
                <Text style={styles.actionBtnTextPrimary}>
                  连发 3 条（验证队列）
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.7}
                onPress={fireCustom}
              >
                <Text style={styles.actionBtnIcon}>✏️</Text>
                <Text style={styles.actionBtnText}>自定义触发</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>💡 说明</Text>
              <Text style={styles.tipText}>
                本页面通过 eventBus.emit('habit:completed') 模拟小智端上报事件。
              </Text>
              <Text style={styles.tipText}>
                真实场景下，应在 WebSocket / 推送接收处调用同样的 emit。
              </Text>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  scrollContent: {
    padding: spacing.lg,
  },

  logoBlock: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    marginBottom: spacing.lg,
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    ...shadow.light,
  },
  logoEmoji: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  logoTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  logoSubtitle: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },

  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  presetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    marginBottom: spacing.xs,
    ...shadow.light,
  },
  presetIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  presetInfo: {
    flex: 1,
  },
  presetTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  presetMeta: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  presetArrow: {
    fontSize: 24,
    color: palette.text.tertiary,
  },

  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.bg.card,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    marginBottom: spacing.xs,
    ...shadow.light,
    gap: spacing.xs,
  },
  actionBtnPrimary: {
    backgroundColor: palette.primary,
  },
  actionBtnIcon: {
    fontSize: 18,
  },
  actionBtnText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  actionBtnTextPrimary: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.inverse,
  },

  tipCard: {
    backgroundColor: palette.brandLight,
    padding: spacing.md,
    borderRadius: radius.card,
    marginTop: spacing.md,
  },
  tipTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: palette.brandDark,
    marginBottom: spacing.xxs,
  },
  tipText: {
    fontSize: fontSize.sm,
    color: palette.brandDark,
    lineHeight: 20,
  },
});
