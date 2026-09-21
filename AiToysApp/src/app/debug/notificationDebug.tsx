/**
 * 通知测试页
 *
 * 一键触发 5 种业务通知（绕过服务端，模拟小智端/设备端事件）。
 *
 * 解锁方式：
 *   - dev 模式默认解锁
 *   - 长按标题 3 次解锁
 *
 * 集成：路由 /NotificationDebug
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  isAvailable,
  registerForPushNotifications,
  cancelAll,
} from '@/services/notification/notificationService';
import {
  notifyHabitReminder,
  notifyHabitCompleted,
  notifyFunnyQuote,
  notifyDeviceLowBattery,
  notifyDeviceOffline,
  notifyWeeklyReport,
} from '@/services/notification/notifiers';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { useSettingStore } from '@/store/useSettingStore';
import { toast } from '@/store/useToastStore';

const BG_COLOR = '#FFEEF6';

const SECRET_TAPS = 3;
const SECRET_WINDOW_MS = 1500;

export default function NotificationDebugPage() {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(__DEV__);
  const taps = useRef<number[]>([]);

  const prefs = useSettingStore((s) => s.notificationPrefs);
  const setNotificationPrefs = useSettingStore((s) => s.setNotificationPrefs);

  useEffect(() => {
    // 自动开启全部开关（方便测试）
    if (unlocked && !prefs?.enabled) {
      setNotificationPrefs({ enabled: true });
    }
  }, [unlocked]);

  const handleTitlePress = useCallback(() => {
    const now = Date.now();
    taps.current = [
      ...taps.current.filter(t => now - t < SECRET_WINDOW_MS),
      now,
    ];
    if (taps.current.length >= SECRET_TAPS) {
      taps.current = [];
      setUnlocked(true);
      Alert.alert('已解锁', '测试面板已开启');
    }
  }, []);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    if (!isAvailable) {
      Alert.alert(
        '通知 SDK 不可用',
        '请先安装 expo-notifications 包：\npnpm add expo-notifications',
      );
      return false;
    }
    const token = await registerForPushNotifications();
    if (token === null && Platform.OS !== 'web') {
      Alert.alert(
        '权限被拒',
        '请到系统设置中开启通知权限',
      );
      return false;
    }
    return true;
  }, []);

  // ============ 测试动作 ============
  const testHabitReminder = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyHabitReminder({
      habitId: 'h1',
      habitName: '刷牙',
      childName: '小宝',
      triggerInSeconds: 5,
    });
    toast.success('已调度：5 秒后提醒「刷牙」');
  }, [ensurePermission]);

  const testHabitCompleted = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyHabitCompleted({
      habitId: 'h1',
      habitName: '刷牙',
      habitIcon: '🪥',
      childName: '小宝',
      points: 10,
      streak: 7,
    });
    toast.success('已发送：习惯完成通知');
  }, [ensurePermission]);

  const testFunnyQuote = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyFunnyQuote({
      dialogueId: 'd1',
      childName: '小宝',
      preview: '妈妈，小蚂蚁睡觉会做梦吗？',
    });
    toast.success('已发送：童言无忌通知');
  }, [ensurePermission]);

  const testLowBattery = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyDeviceLowBattery({ battery: 15 });
    toast.success('已发送：低电量通知');
  }, [ensurePermission]);

  const testOffline = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyDeviceOffline();
    toast.success('已发送：设备离线通知');
  }, [ensurePermission]);

  const testWeeklyReport = useCallback(async () => {
    if (!(await ensurePermission())) return;
    await notifyWeeklyReport({ completedCount: 18, medalCount: 3 });
    toast.success('已发送：周报通知');
  }, [ensurePermission]);

  const testCancelAll = useCallback(async () => {
    await cancelAll();
    toast.info('已清空所有已排程通知');
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleTitlePress} activeOpacity={0.7}>
          <Text style={styles.headerTitle}>通知测试</Text>
        </TouchableOpacity>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Logo 区 */}
        <TouchableOpacity activeOpacity={0.7} onPress={handleTitlePress} style={styles.logoBlock}>
          <Text style={styles.logoEmoji}>🔔</Text>
          <Text style={styles.logoTitle}>通知测试面板</Text>
          <Text style={styles.logoSubtitle}>
            {unlocked
              ? '点击下方按钮触发对应通知'
              : '长按 Logo 3 次解锁测试'}
          </Text>
        </TouchableOpacity>

        {/* 平台状态 */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>expo-notifications</Text>
            <Text style={styles.statusValue}>
              {isAvailable ? '✅ 已加载' : '⚠️ 未加载（mock）'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>通知总开关</Text>
            <Text style={styles.statusValue}>
              {prefs?.enabled ? '✅ 开启' : '⛔ 关闭'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>平台</Text>
            <Text style={styles.statusValue}>{Platform.OS}</Text>
          </View>
        </View>

        {unlocked && (
          <>
            <Text style={styles.sectionTitle}>5 种通知</Text>

            <TestRow
              icon="⏰"
              title="习惯提醒"
              desc="5 秒后弹出"
              color={palette.brand}
              onPress={testHabitReminder}
            />
            <TestRow
              icon="🎉"
              title="习惯完成"
              desc="立即弹出 + 触发 App 内庆典动画"
              color={palette.primary}
              onPress={testHabitCompleted}
            />
            <TestRow
              icon="📻"
              title="童言无忌"
              desc="立即弹出"
              color={palette.success}
              onPress={testFunnyQuote}
            />
            <TestRow
              icon="🔋"
              title="设备低电"
              desc="立即弹出"
              color={palette.warning}
              onPress={testLowBattery}
            />
            <TestRow
              icon="📡"
              title="设备离线"
              desc="立即弹出"
              color={palette.danger}
              onPress={testOffline}
            />
            <TestRow
              icon="📊"
              title="周报通知"
              desc="立即弹出"
              color={palette.primary}
              onPress={testWeeklyReport}
            />

            <Text style={styles.sectionTitle}>维护</Text>
            <TestRow
              icon="🧹"
              title="清空所有已排程通知"
              desc="清除正在排队的所有通知"
              color={palette.text.secondary}
              onPress={testCancelAll}
            />

            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>💡 验证清单</Text>
              <Text style={styles.tipText}>1. 点击「习惯完成」→ 应在 App 内看到 Toast + 庆典弹窗</Text>
              <Text style={styles.tipText}>2. 退出 App，触发「童言无忌」→ 系统通知应出现</Text>
              <Text style={styles.tipText}>3. 点击系统通知 → App 跳转到对应页面</Text>
              <Text style={styles.tipText}>4. 在「设置 → 推送通知」中关闭某类型 → 该类型不再触发</Text>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

interface TestRowProps {
  icon: string;
  title: string;
  desc: string;
  color: string;
  onPress: () => void;
}

function TestRow({ icon, title, desc, color, onPress }: TestRowProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.testBtn, { borderLeftColor: color }]}
    >
      <Text style={styles.testIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.testTitle}>{title}</Text>
        <Text style={styles.testDesc}>{desc}</Text>
      </View>
      <Text style={[styles.testArrow, { color }]}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_COLOR },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 4,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 12,
  },
  backArrow: {
    fontSize: 32,
    color: '#333',
    fontWeight: '300',
    lineHeight: 32,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerRightPlaceholder: { width: 44 },

  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  logoBlock: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    marginBottom: spacing.lg,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  logoEmoji: { fontSize: 56, marginBottom: spacing.xs },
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

  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.lg,
    ...shadow.light,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  statusLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  statusValue: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },

  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: palette.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },

  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    marginBottom: spacing.xs,
    borderLeftWidth: 4,
    ...shadow.light,
    gap: spacing.sm,
  },
  testIcon: {
    fontSize: 24,
    width: 32,
  },
  testTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  testDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  testArrow: {
    fontSize: 24,
    fontWeight: '300',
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
    marginBottom: spacing.xs,
  },
  tipText: {
    fontSize: fontSize.sm,
    color: palette.brandDark,
    lineHeight: 20,
    marginBottom: 2,
  },
});
