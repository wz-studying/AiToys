/**
 * 推送通知设置页
 *
 * 路由: /PushNotification
 *
 * 功能：
 *   - 总开关
 *   - 系统权限状态显示 + 一键申请
 *   - 按类型细分：习惯提醒 / 完成通知 / 童言无忌 / 设备状态 / 周报
 *   - 权限被拒时引导到系统设置
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Switch,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSettingStore } from '@/store/useSettingStore';
import {
  registerForPushNotifications,
  isAvailable,
} from '@/services/notification/notificationService';
import {
  notifyHabitCompleted,
  notifyFunnyQuote,
  notifyMedalUnlocked,
  notifyDeviceLowBattery,
  notifyDeviceOffline,
  notifyWeeklyReport,
  notifyHabitReminder,
} from '@/services/notification/notifiers';
import { useChildStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';

const BG_COLOR = '#FFEEF6';
const CARD_COLOR = '#FFFFFF';

type PrefKey = 'habitReminder' | 'habitCompleted' | 'funnyQuote' | 'medal' | 'device' | 'weeklyReport';

interface PrefRow {
  key: PrefKey;
  title: string;
  icon: string;
  desc: string;
}

const PREF_ROWS: PrefRow[] = [
  { key: 'habitReminder',  title: '习惯提醒',   icon: '⏰', desc: '在习惯计划时间前 10 分钟提醒' },
  { key: 'habitCompleted', title: '完成通知',   icon: '🎉', desc: '孩子完成习惯时通知家长' },
  { key: 'funnyQuote',     title: '童言无忌',   icon: '📻', desc: '检测到有趣对话时通知' },
  { key: 'medal',          title: '勋章解锁',   icon: '🏅', desc: '解锁新勋章时通知家长' },
  { key: 'device',         title: '设备状态',   icon: '🔋', desc: '低电量 / 离线时通知' },
  { key: 'weeklyReport',   title: '周成长报告', icon: '📊', desc: '每周日晚推送本周总结' },
];

export default function PushNotificationPage() {
  const router = useRouter();
  const prefs = useSettingStore((s) => s.notificationPrefs);
  const setNotificationPrefs = useSettingStore((s) => s.setNotificationPrefs);

  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  useEffect(() => {
    // 进入页面时同步权限状态（仅真机有意义）
    if (!isAvailable) {
      setPermissionGranted(true); // mock：认为已授权
      return;
    }
    let mounted = true;
    try {
      const { Notifications } = require('expo-notifications');
      Notifications.getPermissionsAsync().then(({ status }: any) => {
        if (mounted) setPermissionGranted(status === 'granted');
      }).catch(() => {});
    } catch (_e) {}
    return () => { mounted = false; };
  }, []);

  const handleToggleMaster = useCallback(async (value: boolean) => {
    setNotificationPrefs({ enabled: value });

    if (value && isAvailable && permissionGranted !== true) {
      const token = await registerForPushNotifications();
      if (token === null && Platform.OS !== 'web') {
        // 权限被拒
        Alert.alert(
          '通知权限未开启',
          '需要通知权限才能接收提醒。是否前往系统设置？',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '去设置',
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              },
            },
          ],
        );
      } else {
        setPermissionGranted(true);
        toast.success('已开启通知');
      }
    } else if (!value) {
      toast.info('已关闭所有通知');
    }
  }, [permissionGranted, setNotificationPrefs]);

  const handleToggleSub = useCallback((key: PrefKey, value: boolean) => {
    if (!prefs?.enabled) {
      toast.warning('请先开启通知总开关');
      return;
    }
    setNotificationPrefs({ [key]: value });
  }, [prefs, setNotificationPrefs]);

  const handleOpenSystem = useCallback(() => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:').catch(() => {});
    } else {
      Linking.openSettings().catch(() => {});
    }
  }, []);

  const { currentChild } = useChildStore();
  const childName = currentChild?.name ?? '小明';
  const masterEnabled = prefs?.enabled ?? false;

  /**
   * 测试通知：根据偏好检查来决定是否真的发出。
   * 在 Web / 无 SDK 环境下，会通过 console.log mock 出来，
   * 并且 toast 弹出来一条"已模拟发送"，便于在浏览器中验证整条链路。
   */
  const runTestNotify = useCallback(async (kind: string, fn: () => Promise<unknown>) => {
    try {
      await fn();
      const platformNote = isAvailable ? '' : '（Web/模拟环境）';
      toast.success(`已发送「${kind}」通知${platformNote}`);
    } catch (e: any) {
      toast.error(`发送失败：${e?.message ?? '未知错误'}`);
    }
  }, []);

  const handleTestHabit = useCallback(() =>
    runTestNotify('习惯完成', () => notifyHabitCompleted({
      habitId: 'demo-1',
      habitName: '阅读时间',
      childName,
      habitIcon: '📚',
      points: 10,
      streak: 7,
    })), [runTestNotify, childName]);

  const handleTestQuote = useCallback(() =>
    runTestNotify('童言无忌', () => notifyFunnyQuote({
      dialogueId: 'demo-q1',
      childName,
      preview: '小智，你为什么叫小智？',
    })), [runTestNotify, childName]);

  const handleTestMedal = useCallback(() =>
    runTestNotify('勋章解锁', () => notifyMedalUnlocked({
      medalId: 'demo-m1',
      medalName: '坚持7天',
      medalIcon: '🌈',
      childName,
    })), [runTestNotify, childName]);

  const handleTestLowBattery = useCallback(() =>
    runTestNotify('低电量', () => notifyDeviceLowBattery({ battery: 18 })),
  [runTestNotify]);

  const handleTestOffline = useCallback(() =>
    runTestNotify('设备离线', () => notifyDeviceOffline()),
  [runTestNotify]);

  const handleTestWeekly = useCallback(() =>
    runTestNotify('周报', () => notifyWeeklyReport({
      completedCount: 15,
      medalCount: 2,
    })), [runTestNotify]);

  const handleTestReminder = useCallback(() =>
    runTestNotify('习惯提醒', () => notifyHabitReminder({
      habitId: 'demo-r1',
      habitName: '刷牙',
      childName,
      triggerInSeconds: 5,
    })), [runTestNotify, childName]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>推送通知</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 系统权限卡片 */}
        <View style={styles.permissionCard}>
          <View style={styles.permissionRow}>
            <Text style={styles.permissionIcon}>
              {permissionGranted === false ? '🔕' : '🔔'}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.permissionTitle}>系统通知权限</Text>
              <Text style={styles.permissionDesc}>
                {permissionGranted === false
                  ? '通知权限未开启，前往系统设置开启'
                  : permissionGranted === true
                  ? '已开启，可正常接收推送'
                  : '检查中…'}
              </Text>
            </View>
            {permissionGranted === false ? (
              <TouchableOpacity onPress={handleOpenSystem} style={styles.goBtn}>
                <Text style={styles.goBtnText}>去开启</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* 总开关 + 分类型开关 */}
        <View style={styles.card}>
          <View style={styles.masterRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.masterTitle}>接收推送通知</Text>
              <Text style={styles.masterDesc}>
                关闭后将不再接收任何推送
              </Text>
            </View>
            <Switch
              value={masterEnabled}
              onValueChange={handleToggleMaster}
              trackColor={{ false: '#E0E0E0', true: palette.primary }}
              thumbColor="#FFFFFF"
              ios_backgroundColor="#E0E0E0"
            />
          </View>
        </View>

        <View style={[styles.card, !masterEnabled && styles.cardDisabled]}>
          <Text style={styles.sectionTitle}>通知类型</Text>
          {PREF_ROWS.map((row, idx) => (
            <React.Fragment key={row.key}>
              {idx > 0 ? <View style={styles.divider} /> : null}
              <View style={styles.row}>
                <Text style={styles.rowIcon}>{row.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowDesc}>{row.desc}</Text>
                </View>
                <Switch
                  value={!!prefs?.[row.key]}
                  onValueChange={(v) => handleToggleSub(row.key, v)}
                  disabled={!masterEnabled}
                  trackColor={{
                    false: '#E0E0E0',
                    true: palette.primary,
                  }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor="#E0E0E0"
                />
              </View>
            </React.Fragment>
          ))}
        </View>

        <Text style={styles.hint}>
          💡 关闭某个类型后，仍可在 App 内通过消息中心查看历史
        </Text>

        {/* 测试通知区（验证 6 种通知均能触发） */}
        <View style={styles.testCard}>
          <Text style={styles.testCardTitle}>🧪 通知测试</Text>
          <Text style={styles.testCardSubtitle}>
            点击下方按钮立即触发对应通知（Web 端会模拟输出，真机端调系统通知）
          </Text>

          <View style={styles.testRow}>
            <TestBtn emoji="🎉" label="完成" onPress={handleTestHabit} />
            <TestBtn emoji="📻" label="童言" onPress={handleTestQuote} />
            <TestBtn emoji="🏅" label="勋章" onPress={handleTestMedal} />
          </View>
          <View style={styles.testRow}>
            <TestBtn emoji="⏰" label="提醒" onPress={handleTestReminder} />
            <TestBtn emoji="🔋" label="低电" onPress={handleTestLowBattery} />
            <TestBtn emoji="⚠️" label="离线" onPress={handleTestOffline} />
          </View>
          <View style={styles.testRow}>
            <TestBtn emoji="📊" label="周报" onPress={handleTestWeekly} wide />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TestBtn({
  emoji,
  label,
  onPress,
  wide,
}: {
  emoji: string;
  label: string;
  onPress: () => void;
  wide?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.testBtn, wide && styles.testBtnWide]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.testBtnEmoji}>{emoji}</Text>
      <Text style={styles.testBtnLabel}>{label}</Text>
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
    backgroundColor: BG_COLOR,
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
  },
  headerRightPlaceholder: { width: 44 },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 8,
  },

  permissionCard: {
    backgroundColor: '#FFF7E6',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.warningLight,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  permissionIcon: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  permissionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  permissionDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  goBtn: {
    backgroundColor: palette.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  goBtnText: {
    color: '#FFFFFF',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardDisabled: { opacity: 0.6 },

  masterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    minHeight: 56,
  },
  masterTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  masterDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },

  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: palette.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    minHeight: 60,
    gap: spacing.sm,
  },
  rowIcon: {
    fontSize: 22,
    width: 28,
  },
  rowTitle: {
    fontSize: fontSize.md,
    fontWeight: '500',
    color: palette.text.primary,
    marginBottom: 2,
  },
  rowDesc: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },

  hint: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    marginTop: spacing.sm,
    marginLeft: 4,
    lineHeight: 20,
  },

  /* 测试通知卡片 */
  testCard: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    padding: spacing.md,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  testCardTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  testCardSubtitle: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  testRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  testBtn: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  testBtnWide: {
    flex: 1,
  },
  testBtnEmoji: {
    fontSize: 22,
    marginBottom: 2,
  },
  testBtnLabel: {
    fontSize: 12,
    color: palette.text.primary,
    fontWeight: '500',
  },
});
