/**
 * 今日 Tab — 习惯养成指挥中心 + 孩子状态快照
 *
 * 定位："3 秒了解孩子今天的状态"
 *
 * 区块（从上到下）：
 *  1. 顶部问候区（问候语 + 成长天数 + 设备状态文案）
 *  2. 今日进度环（2/4 + 温情文案）
 *  3. 今日待办习惯（待完成 ≤3 + "提醒我"）
 *  4. 今日童言无忌（最新会话的最新 2 条消息）
 *  5. 今日情绪小标签（已记录 / 未记录引导）
 *
 * 风格：温暖橙 + 圆润卡片 + 柔和阴影
 * 设计令牌：palette / radius / spacing / fontSize / fontWeight / shadow
 *
 * 历史：本页原含「性格/语音/勋章/快捷动作/设备设置」五大模块，已迁移到「小智的家」Tab。
 *       本页聚焦"今日快照"。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  palette,
  spacing,
  radius,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import { useChildStore, useDeviceStore, useHabitStore } from '@/store';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { ProgressRing } from '@/pages/Habit/components/ProgressRing';
import { useTodayCheckin } from '@/pages/Habit/hooks/useTodayCheckin';
import { useEmotion } from '@/pages/Habit/hooks/useEmotion';
import { EMOTION_META, type EmotionType } from '@/pages/Habit/components/emotionMeta';
import { useSessionList } from '@/pages/Chat/hooks/useSessionList';
import { useMessages } from '@/pages/Chat/hooks/useMessages';
import { SkeletonList } from '@/components/common/Skeleton';
import { toast } from '@/store/useToastStore';
import { eventBus, HabitEvents } from '@/utils/eventBus';
import { getGreeting, getLifeDays, formatTimeSince, getDeviceCopy } from '@/utils/homeUtils';

// ============ 孩子档案（来自 useChildStore）===========
// 使用 currentChild 替代硬编码数据

// ============ 子组件：今日主动沟通提示 ============
/**
 * 任务规范：「活人感」——家长应该看到"今天小智主动问候了 N 次"
 * 即使是 0 次也要显示，让家长感知到「主动沟通」这条线索。
 * 使用子组件 + 独立订阅 store，避免触发 HomeScreen 重渲染。
 */
function ProactiveHint({ childId }: { childId: number | null }) {
  // 订阅 byChild，确保新增日志时即时刷新
  const byChild = useActivityLogStore((s) => s.byChild);
  if (childId == null) return null;
  const list = byChild[childId] ?? [];
  const todayKey = (() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  })();
  const count = list.filter((e) => e.at.startsWith(todayKey)).length;
  return (
    <Text style={styles.proactiveHint}>
      📣 今天小智主动问候了 {count} 次
    </Text>
  );
}

// ============ 组件 ============
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // 注意：now 同时用于 getGreeting 和同步时间格式化，使用 useState + 30s 周期刷新
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(t);
  }, []);

  // ===== Store =====
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const {
    getStatusText,
    getBatteryLevel,
    getPrimaryDevice,
    fetchDevices,
    refreshDeviceStatus,
    setDeviceStatus,
    lastSyncTime,
    isRefreshing: isDeviceRefreshing,
    activity,
    activityUpdatedAt,
  } = useDeviceStore();
  const {
    sendReminder,
    isRemindedToday,
    isSubmitting: isReminderSubmitting,
  } = useHabitStore();
  const primaryDevice = getPrimaryDevice();
  const isOnline = primaryDevice?.isOnline === 1;
  const battery = getBatteryLevel();

  // 记录"上一次"状态用于检测变化方向
  const prevOnlineRef = useRef<boolean | null>(null);
  const prevBatteryRef = useRef<number | null>(null);

  useEffect(() => {
    fetchDevices().catch(() => {});
  }, [fetchDevices]);

  // 检测设备状态变化方向
  useEffect(() => {
    const prevOnline = prevOnlineRef.current;
    const prevBattery = prevBatteryRef.current;
    if (prevOnline !== null && prevOnline !== isOnline) {
      // 离线 ↔ 在线 切换
      const now = Date.now();
      // 给设备卡一个"高亮闪一下"的标记（持续 1.6s）
      setDevicePulseAt(now);
    }
    if (
      prevBattery !== null &&
      prevBattery > 20 &&
      battery <= 20
    ) {
      // 刚进入低电量
      setLowBatteryAlert(true);
      setTimeout(() => setLowBatteryAlert(false), 4000);
    }
    prevOnlineRef.current = isOnline;
    prevBatteryRef.current = battery;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline, battery]);

  // 同步时间格式化（now 由顶层 useState 提供）
  const syncTimeText = useMemo(() => {
    if (!lastSyncTime) return '尚未同步';
    const diffMs = now.getTime() - lastSyncTime;
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 30) return '刚刚更新';
    if (diffSec < 60) return '30 秒前更新';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 5) return `${diffMin} 分钟前更新`;
    if (diffMin < 60) return `${diffMin} 分钟前更新`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} 小时前更新`;
    return `${Math.floor(diffHour / 24)} 天前更新`;
  }, [lastSyncTime, now]);

  const syncTimeTooOld = useMemo(() => {
    if (!lastSyncTime) return true;
    return now.getTime() - lastSyncTime > 30 * 60 * 1000;
  }, [lastSyncTime, now]);

  // 电量估算文案
  const batteryHint = useMemo(() => {
    if (!isOnline) return '小智去休息了，等会儿再来吧 💤';
    if (battery >= 70) return '电量充足，还能陪小明很久 ✨';
    if (battery >= 30) {
      // 估算：30%~70% → 假设 4h 满电
      const hours = Math.max(1, Math.round((battery / 100) * 8));
      return `电量还可以陪伴约 ${hours} 小时`;
    }
    if (battery >= 10) return '电量不多了，记得充电哦';
    return '快没电了，请立即充电！';
  }, [isOnline, battery]);

  // 设备卡"变化高亮闪"动画
  const [devicePulseAt, setDevicePulseAt] = useState<number | null>(null);
  const devicePulseOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (devicePulseAt === null) return;
    devicePulseOpacity.setValue(0.45);
    Animated.timing(devicePulseOpacity, {
      toValue: 0,
      duration: 1500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [devicePulseAt, devicePulseOpacity]);

  // 设备卡"持续呼吸"动画（始终低强度运行，仅在刷新时增强）
  const breatheAnim = useRef(new Animated.Value(0.85)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 0.85,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breatheAnim]);

  // 低电量预警条短暂显示
  const [lowBatteryAlert, setLowBatteryAlert] = useState(false);
  const lowBatterySlide = useRef(new Animated.Value(-40)).current;
  useEffect(() => {
    if (lowBatteryAlert) {
      Animated.spring(lowBatterySlide, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 9,
      }).start();
    } else {
      Animated.timing(lowBatterySlide, {
        toValue: -40,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [lowBatteryAlert, lowBatterySlide]);

  // 长按设备卡 → 模拟状态变更（开发模式）
  // 使用自定义 Modal 替代 Alert.alert：RN Web 上 Alert.alert 在某些版本不稳定
  const [devSheetOpen, setDevSheetOpen] = useState(false);
  const handleDeviceCardLongPress = useCallback(() => {
    setDevSheetOpen(true);
  }, []);

  const applyDeviceSim = useCallback(
    (label: string, opts: {
      isOnline?: boolean;
      battery?: number;
      activity?: string;
    }) => {
      if (typeof opts.isOnline === 'boolean' || typeof opts.battery === 'number') {
        setDeviceStatus({
          isOnline: opts.isOnline,
          battery: opts.battery,
        });
      }
      if (opts.activity) {
        useDeviceStore.getState().setDeviceActivity(opts.activity);
        // 同步写入 ActivityLog（用于首页"主动问候 N 次"计数）
        // 仅当 childId 存在 & 文本像"主动型"时记入；useActivityLogStore 内部会去重
        const childId = useChildStore.getState().currentChild?.id ?? null;
        if (childId != null) {
          useActivityLogStore.getState().record(childId, opts.activity);
        }
      }
      toast.success(`已模拟：${label}`);
      setDevSheetOpen(false);
    },
    [setDeviceStatus],
  );

  // ===== 数据源 =====
  const { data, loading, refreshing, refresh } = useTodayCheckin(childId);
  const { today: todayEmotion, loading: emotionLoading } = useEmotion(childId);
  const { list: sessionList } = useSessionList(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages: latestMessages, loading: messagesLoading } = useMessages(
    latestSessionId,
    childId,
  );

  // ===== 派生数据 =====
  const tasks = data?.tasks ?? [];
  const completed = data?.completedCount ?? 0;
  const total = data?.totalDue ?? 0;
  const remaining = Math.max(0, total - completed);

  /** 待办习惯（按时间排序，取前 3 条） */
  const todoHabits = useMemo(() => {
    return tasks
      .filter((t) => t.checkInStatus !== 'completed')
      .sort((a, b) => (a.remindTime ?? '').localeCompare(b.remindTime ?? ''))
      .slice(0, 3);
  }, [tasks]);

  const allDone = total > 0 && completed >= total;

  const childName = currentChild?.name ?? currentChild?.childName ?? '宝贝';
  const greeting = useMemo(() => getGreeting(now), [now]);
  const lifeDays = useMemo(() => getLifeDays(currentChild?.birthDate ?? null, now), [now, currentChild]);
  const deviceCopy = useMemo(
    () => getDeviceCopy(isOnline, battery),
    [isOnline, battery],
  );

  // ===== 待办习惯：默认只展开 1 条 =====
  const [expanded, setExpanded] = useState(false);

  // ===== 提醒按钮：3 秒后恢复 =====
  const [remindedId, setRemindedId] = useState<string | null>(null);
  const remindTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ===== 全部完成庆祝动画 =====
  const celebrateScale = useRef(new Animated.Value(0.96)).current;
  const celebrateGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (allDone) {
      // 缩放弹跳
      Animated.sequence([
        Animated.timing(celebrateScale, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: true,
        }),
      ]).start();
      // 金色微闪循环
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(celebrateGlow, {
            toValue: 1,
            duration: 1400,
            useNativeDriver: false,
          }),
          Animated.timing(celebrateGlow, {
            toValue: 0,
            duration: 1400,
            useNativeDriver: false,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      celebrateScale.setValue(0.96);
      celebrateGlow.setValue(0);
    }
  }, [allDone, celebrateScale, celebrateGlow]);

  useEffect(() => {
    return () => {
      if (remindTimer.current) clearTimeout(remindTimer.current);
    };
  }, []);

  const todayEmotionMeta = todayEmotion
    ? EMOTION_META[todayEmotion.emotionType as EmotionType]
    : null;

  /** 聊天预览：最新会话的最新 2 条消息 */
  const previewMessages = useMemo(
    () => (latestMessages ?? []).slice(-2).reverse(),
    [latestMessages],
  );

  // ===== 童言无忌收藏（任务规范：被标记对话优先展示）=====
  const { hydrate: hydrateQuotes, byChild: quotesByChild } =
    useFavoriteQuoteStore();
  const favoriteQuotes = useMemo(() => {
    if (!currentChild) return [];
    return (quotesByChild[currentChild.id] ?? [])
      .slice()
      .sort((a, b) => (a.markedAt < b.markedAt ? 1 : -1));
  }, [quotesByChild, currentChild]);

  // 进入首页时拉取（用于标记的实时同步）
  useEffect(() => {
    hydrateQuotes();
  }, [hydrateQuotes]);

  // ===== 点击 =====
  const onRefresh = useCallback(async () => {
    await Promise.all([
      refresh(),
      refreshDeviceStatus().catch(() => false),
    ]);
  }, [refresh, refreshDeviceStatus]);

  const goHabits = useCallback(() => {
    router.push('/(tabs)/habits' as any);
  }, [router]);

  const goEmotion = useCallback(() => {
    router.push('/(tabs)/habits?tab=emotion' as any);
  }, [router]);

  const goChat = useCallback(() => {
    router.push('/chat' as any);
  }, [router]);

  /** 发送提醒给小智（小智会去提醒孩子） */
  const handleRemind = useCallback(async (taskId: string, taskName: string) => {
    const numericTaskId = Number(taskId);
    if (remindedId === taskId) return;

    // 先显示loading状态
    setRemindedId(taskId);
    toast.info('小智正在提醒中...');

    try {
      const success = await sendReminder(numericTaskId, childId ?? undefined);

      if (success) {
        toast.success(
          `小智已经去提醒 ${childName}：${taskName} 啦！`,
          '提醒已送达'
        );
      } else {
        toast.error(
          `提醒发送失败`,
          '请检查设备是否在线'
        );
      }
    } catch (error) {
      toast.error('提醒发送失败', '请稍后重试');
    }

    // 3秒后恢复按钮状态
    if (remindTimer.current) clearTimeout(remindTimer.current);
    remindTimer.current = setTimeout(() => {
      setRemindedId(null);
      remindTimer.current = null;
    }, 3000);
  }, [remindedId, childName, childId, sendReminder]);

  // 长按进度环：模拟一次打卡完成 → 弹出庆祝弹窗（测试入口）
  const handleProgressRingLongPress = useCallback(() => {
    const sampleHabits = [
      { name: '刷牙', icon: '🦷', points: 10, streak: 7 },
      { name: '阅读时间', icon: '📚', points: 10, streak: 14 },
      { name: '收拾玩具', icon: '🧸', points: 8, streak: 3 },
      { name: '早睡早起', icon: '🌙', points: 12, streak: 21 },
    ];
    const pick = sampleHabits[Math.floor(Math.random() * sampleHabits.length)];
    eventBus.emit(HabitEvents.COMPLETED, {
      habitName: pick.name,
      habitIcon: pick.icon,
      childName: childName,
      points: pick.points,
      streak: pick.streak,
      finishedAt: new Date().toISOString(),
    });
    toast.success(`已模拟打卡：${pick.name} +${pick.points} 分`, `连续 ${pick.streak} 天`);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={palette.bg.page} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ===== 0. 电量预警条（任务规范：提前预警，避免家长发现时已断电）=====
            · 仅在低电量时显示，≤20% 红色 + 高优先级，21-30% 黄色 + 提醒
            · 点击直接跳到设备绑定页 */}
        {isOnline && battery > 0 && battery <= 30 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/devices' as any)}
            style={[
              styles.batteryAlertBar,
              battery <= 20
                ? styles.batteryAlertBarDanger
                : styles.batteryAlertBarWarn,
            ]}
          >
            <Text style={styles.batteryAlertEmoji}>🔋</Text>
            <Text style={styles.batteryAlertText}>
              {battery <= 20
                ? `小智电量仅剩 ${battery}%，请尽快充电！`
                : `小智电量偏低（${battery}%），记得抽空充电哦`}
            </Text>
            <Text style={styles.batteryAlertArrow}>›</Text>
          </TouchableOpacity>
        ) : null}

        {/* ===== 1. 顶部问候区 ===== */}
        <View
          style={[
            styles.topHeader,
            { paddingTop: insets.top + spacing.sm },
          ]}
        >
          <Text style={styles.greetingText}>{greeting}</Text>
          {lifeDays !== null && (
            <Text style={styles.greetingMeta}>
              🌱 陪伴 {childName} 第 {lifeDays} 天
            </Text>
          )}
          {/* ===== 任务规范：「活人感」—— 今日小智主动沟通次数 ===== */}
          <ProactiveHint childId={currentChild?.id ?? null} />
        </View>

        {/* ===== 1.5 设备状态卡 · 实时陪伴 ===== */}
        {primaryDevice ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onLongPress={handleDeviceCardLongPress}
          delayLongPress={500}
          style={[
            styles.deviceCard,
            !isOnline && styles.deviceCardOffline,
            isOnline && battery <= 20 && styles.deviceCardLowBattery,
            isDeviceRefreshing && styles.deviceCardRefreshing,
          ]}
        >
          {/* 状态变化时的闪烁层 */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.devicePulse,
              { opacity: devicePulseOpacity },
            ]}
          />

          {/* 低电量预警条（电量 ≤20 时从顶部滑入） */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.lowBatteryBar,
              { transform: [{ translateY: lowBatterySlide }] },
            ]}
          >
            <Text style={styles.lowBatteryBarText}>
              🔋 小智快没电了，请尽快充电
            </Text>
          </Animated.View>

          <View style={styles.deviceRow}>
            <Animated.View
              style={[
                styles.deviceEmojiWrap,
                {
                  backgroundColor: !isOnline
                    ? '#F0F1F4'
                    : battery <= 20
                      ? '#FFF3E0'
                      : '#E8F5E9',
                  transform: [{ scale: breatheAnim }],
                },
              ]}
            >
              <Text style={styles.deviceEmoji}>
                {isOnline ? (battery <= 20 ? '⚠️' : '🤖') : '💤'}
              </Text>
            </Animated.View>

            <View style={{ flex: 1 }}>
              <Text style={styles.deviceTitle}>
                {isOnline
                  ? battery <= 20
                    ? '小智有点困了'
                    : activity
                      ? `小智此刻在${activity}`
                      : '小智正在陪小明'
                  : '小智去休息了'}
                {isDeviceRefreshing ? ' · 刷新中…' : null}
              </Text>
              <Text style={styles.deviceCopy}>
                {isOnline
                  ? battery <= 20
                    ? '小智有点困了，该充电啦 🔋'
                    : activity || '精神饱满 ✨'
                  : '等会儿再来吧 💤'}
              </Text>

              {/* 同步时间行 */}
              <View style={styles.syncRow}>
                <View
                  style={[
                    styles.syncDot,
                    {
                      backgroundColor: !isOnline
                        ? '#9CA3AF'
                        : battery <= 20
                          ? '#FF4D4F'
                          : syncTimeTooOld
                            ? '#FFB020'
                            : '#34C759',
                    },
                  ]}
                />
                <Text style={styles.syncTimeText}>
                  {isDeviceRefreshing ? '刷新中…' : syncTimeText}
                </Text>
                {syncTimeTooOld && !isDeviceRefreshing && (
                  <TouchableOpacity
                    style={styles.syncRefreshBtn}
                    onPress={() => refreshDeviceStatus().catch(() => {})}
                    hitSlop={8}
                  >
                    <Text style={styles.syncRefreshBtnText}>🔄 点击刷新</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* 动作时间行（有动作时显示） */}
              {isOnline && !!activity && (
                <View style={styles.activityRow}>
                  <Text style={styles.activityText}>⏱ {activity}</Text>
                  {activityUpdatedAt && (
                    <Text style={styles.activityTimeText}>
                      {formatTimeSince(activityUpdatedAt)}
                    </Text>
                  )}
                </View>
              )}
            </View>

            {/* 电量环 */}
            <View style={styles.batteryWrap}>
              <View
                style={[
                  styles.batteryIconWrap,
                  { borderColor: battery <= 20 ? '#FF4D4F' : '#34C759' },
                ]}
              >
                <View
                  style={[
                    styles.batteryFill,
                    {
                      height: `${battery}%`,
                      backgroundColor:
                        battery <= 20
                          ? '#FF4D4F'
                          : battery <= 50
                          ? '#FFB020'
                          : '#34C759',
                    },
                  ]}
                />
                <Text style={styles.batteryPercent}>{battery}%</Text>
              </View>
            </View>
          </View>

          {/* 电量估算 */}
          <Text style={styles.batteryHint}>{batteryHint}</Text>
        </TouchableOpacity>
        ) : (
        /* 无设备时的引导卡片：长按也能打开模拟面板（开发模式）*/
        <TouchableOpacity
          style={styles.deviceCard}
          activeOpacity={0.85}
          onPress={() => router.push('/devices' as any)}
          onLongPress={handleDeviceCardLongPress}
          delayLongPress={500}
        >
          <View style={styles.deviceRow}>
            <View style={[styles.deviceEmojiWrap, { backgroundColor: '#FFF3E0' }]}>
              <Text style={styles.deviceEmoji}>🏠</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deviceTitle}>还没有绑定小智</Text>
              <Text style={styles.deviceCopy}>绑定后可在首页看到小智的状态哦</Text>
              <Text style={[styles.deviceCopy, { color: '#94A3B8', fontSize: 12, marginTop: 2 }]}>
                ⤵ 长按此处打开【设备状态模拟】（开发模式）
              </Text>
            </View>
            <Text style={styles.deviceCopy}>›</Text>
          </View>
        </TouchableOpacity>
        )}

        {/* ===== 2. 今日进度环 ===== */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.progressCard}
          onPress={goHabits}
          onLongPress={handleProgressRingLongPress}
          delayLongPress={600}
        >
          <Text style={styles.progressLabel}>今日完成度</Text>
          <View style={styles.progressRingWrap}>
            <View style={styles.progressRingInner}>
              <Text style={styles.progressNumber}>
                <Text style={styles.progressNumber}>{completed}</Text>
                <Text style={styles.progressTotal}> /{total}</Text>
              </Text>
            </View>
            <View style={styles.progressRingSvg}>
              <ProgressRing
                percent={total === 0 ? 0 : Math.round((completed / total) * 100)}
                size={132}
                segments={14}
                showLabel={false}
              />
            </View>
          </View>
          <Text style={styles.progressHint}>
            {total === 0
              ? '🧸 小智还不知道小明喜欢什么，来定个第一个小目标吧！'
              : allDone
              ? '🎉 今天的小惊喜全部完成啦！小明真棒！'
              : remaining === 1
              ? `今天还有最后 1 件小惊喜在等着 ${childName}，加油！✨`
              : `今天已完成 ${completed} 件，还有 ${remaining} 件小惊喜在等 ${childName} ✨`}
          </Text>
          <Text style={styles.progressLink}>› 打开习惯 Tab</Text>
        </TouchableOpacity>

        {/* ===== 3. 今日童言无忌：先显示收藏的金句（任务规范：被标记优先），再显示最新对话 ===== */}
        <View style={styles.section}>
          {/* 标题行：左侧标题 + 右侧"全部语录"入口 */}
          <View style={styles.quotesHeader}>
            <Text style={styles.sectionTitle}>
              ❤️ 童言无忌 · 今天小明说了啥？
            </Text>
            {favoriteQuotes.length > 0 ? (
              <TouchableOpacity
                onPress={() => router.push('/favorite-quotes' as any)}
                hitSlop={8}
              >
                <Text style={styles.quotesMore}>查看全部 {favoriteQuotes.length} 条 ›</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.chatCard}>
            {/* === 收藏金句置顶（最多 2 条） === */}
            {favoriteQuotes.length > 0 ? (
              <View style={styles.favoritesBox}>
                {favoriteQuotes.slice(0, 2).map((q) => (
                  <TouchableOpacity
                    key={q.id}
                    style={styles.favoriteItem}
                    activeOpacity={0.8}
                    onPress={() => router.push(`/chat/session/${q.sessionId}` as any)}
                  >
                    <Text style={styles.favoriteEmoji}>❤️</Text>
                    <Text style={styles.favoriteContent} numberOfLines={2}>
                      "{q.content}"
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            {/* === 最新对话（兜底） === */}
            {messagesLoading && !latestSessionId ? (
              <SkeletonList rows={2} rowHeight={48} spacing={10} />
            ) : previewMessages.length === 0 && favoriteQuotes.length === 0 ? (
              <View style={styles.chatEmpty}>
                <Text style={styles.chatEmptyEmoji}>🌱</Text>
                <Text style={styles.chatEmptyText}>
                  今天还没和小智说悄悄话
                </Text>
                <Text style={styles.chatEmptySub}>
                  聊聊天，有趣对话会出现在这里 ✨
                </Text>
                <TouchableOpacity
                  style={styles.chatEmptyBtn}
                  onPress={goChat}
                  activeOpacity={0.8}
                >
                  <Text style={styles.chatEmptyBtnText}>🎤 去和小智说话</Text>
                </TouchableOpacity>
              </View>
            ) : previewMessages.length > 0 ? (
              previewMessages.map((m) => {
                const isKid = m.role === 'user';
                return (
                  <View
                    key={m.id}
                    style={[
                      styles.bubbleRow,
                      isKid ? styles.bubbleRowKid : styles.bubbleRowAi,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isKid ? styles.bubbleKid : styles.bubbleAi,
                      ]}
                    >
                      <Text
                        style={[
                          styles.bubbleText,
                          isKid ? styles.bubbleTextKid : styles.bubbleTextAi,
                        ]}
                      >
                        {m.content}
                      </Text>
                    </View>
                  </View>
                );
              })
            ) : null}
            {previewMessages.length > 0 ? (
              <TouchableOpacity
                style={styles.viewMoreBtn}
                onPress={goChat}
                activeOpacity={0.7}
              >
                <Text style={styles.viewMoreText}>查看完整对话 ›</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* ===== 4. 今日情绪 ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💭 今天小明心情怎么样？</Text>
          <TouchableOpacity
            style={[
              styles.emotionCard,
              todayEmotionMeta
                ? styles.emotionCardFilled
                : styles.emotionCardEmpty,
            ]}
            onPress={goEmotion}
            activeOpacity={0.85}
          >
            {emotionLoading && !todayEmotionMeta ? (
              <SkeletonList rows={1} rowHeight={40} />
            ) : todayEmotionMeta ? (
              <>
                <Text style={styles.emotionEmoji}>{todayEmotionMeta.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.emotionTitle}>
                    今天的心情：{todayEmotionMeta.label}
                  </Text>
                  {todayEmotion?.eventText ? (
                    <Text style={styles.emotionDesc} numberOfLines={1}>
                      {todayEmotion.eventText}
                    </Text>
                  ) : (
                    <Text style={styles.emotionDesc}>点击查看或修改记录</Text>
                  )}
                </View>
              </>
            ) : (
              <>
                <Text style={styles.emotionEmoji}>💭</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.emotionTitle}>今天小明心情怎么样？</Text>
                  <Text style={styles.emotionDesc}>
                    来这里告诉小智今天的小心情吧～
                  </Text>
                </View>
                <Text style={styles.emotionArrow}>›</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* ===== 5. 今天的小惊喜（折叠版待办） ===== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>✨ 今天的小惊喜</Text>
          <View style={styles.sectionCard}>
            {loading && tasks.length === 0 ? (
              <SkeletonList rows={2} rowHeight={56} spacing={10} />
            ) : allDone ? (
              <Animated.View
                style={[
                  styles.celebrateCard,
                  {
                    borderColor: celebrateGlow.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['#FFD700', '#FFA500'],
                    }),
                    transform: [{ scale: celebrateScale }],
                  },
                ]}
              >
                <Text style={styles.celebrateEmoji}>🎉✨🎉</Text>
                <Text style={styles.celebrateTitle}>
                  今天的小惊喜都完成啦！小明真棒！
                </Text>
                <Text style={styles.celebrateSub}>
                  我们做时间的小主人，明天继续 ✨
                </Text>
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
                {/* 默认只展开 1 条 */}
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
                          style={[
                            styles.todoRemindBtn,
                            isReminded && styles.todoRemindBtnActive,
                          ]}
                          onPress={() => handleRemind(taskIdStr, t.taskName)}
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
                {/* 展开更多按钮 */}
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
              <TouchableOpacity
                style={styles.viewMoreBtn}
                onPress={goHabits}
                activeOpacity={0.7}
              >
                <Text style={styles.viewMoreText}>去习惯 Tab 看看 ›</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>

      {/* ===== 设备状态模拟面板（长按设备卡触发） ===== */}
      <Modal
        visible={devSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDevSheetOpen(false)}
        statusBarTranslucent
      >
        <Pressable style={styles.devSheetMask} onPress={() => setDevSheetOpen(false)}>
          <Pressable style={styles.devSheet} onPress={(e) => e.stopPropagation?.()}>
            <Text style={styles.devSheetTitle}>🧪 设备状态模拟</Text>
            <Text style={styles.devSheetSub}>选择一个状态进行测试（仅开发模式）</Text>

            <TouchableOpacity
              style={[styles.devSheetItem, styles.devSheetItemDanger]}
              onPress={() => applyDeviceSim('在线 · 15% 低电量', { isOnline: true, battery: 15 })}
            >
              <Text style={styles.devSheetItemEmoji}>🔋</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>低电 20%</Text>
                <Text style={styles.devSheetItemDesc}>触发低电量预警条 + 真实通知</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.devSheetItem, styles.devSheetItemMuted]}
              onPress={() => applyDeviceSim('离线', { isOnline: false })}
            >
              <Text style={styles.devSheetItemEmoji}>💤</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>离线</Text>
                <Text style={styles.devSheetItemDesc}>触发离线通知 + 设备卡变灰</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.devSheetItem}
              onPress={() => applyDeviceSim('在线 · 80% 电量', { isOnline: true, battery: 80 })}
            >
              <Text style={styles.devSheetItemEmoji}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>在线 · 80% 电量</Text>
                <Text style={styles.devSheetItemDesc}>恢复正常状态</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.devSheetItem}
              onPress={() => applyDeviceSim('在线 · 讲故事', { isOnline: true, battery: 80, activity: '正在讲故事' })}
            >
              <Text style={styles.devSheetItemEmoji}>📖</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>在线 · 讲故事</Text>
                <Text style={styles.devSheetItemDesc}>记录一次主动问候 +1</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.devSheetItem}
              onPress={() => applyDeviceSim('在线 · 问候小明', { isOnline: true, battery: 70, activity: '问候小明今天在学校怎么样' })}
            >
              <Text style={styles.devSheetItemEmoji}>👋</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>在线 · 问候小明</Text>
                <Text style={styles.devSheetItemDesc}>记录一次主动问候 +1</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.devSheetItem}
              onPress={() => applyDeviceSim('在线 · 等小明回家', { isOnline: true, battery: 60, activity: '等小明回家' })}
            >
              <Text style={styles.devSheetItemEmoji}>🏠</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>在线 · 等小明回家</Text>
                <Text style={styles.devSheetItemDesc}>不计入主动问候</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.devSheetItem, styles.devSheetItemMuted]}
              onPress={() => applyDeviceSim('在线 · 待机中', { isOnline: true, battery: 90, activity: '待机中' })}
            >
              <Text style={styles.devSheetItemEmoji}>😴</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.devSheetItemTitle}>在线 · 待机中</Text>
                <Text style={styles.devSheetItemDesc}>不计入主动问候</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.devSheetCancel}
              onPress={() => setDevSheetOpen(false)}
            >
              <Text style={styles.devSheetCancelText}>取消</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export { HomeScreen };

// ============ 样式 ============
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },

  // ===== 1. 顶部问候 =====
  topHeader: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  // ===== 设备状态卡 =====
  deviceCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    ...shadow.light,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  deviceCardOffline: {
    backgroundColor: '#F5F6F8',
    borderColor: '#E5E7EB',
  },
  deviceCardLowBattery: {
    backgroundColor: '#FFF7E6',
    borderColor: '#FFD180',
  },
  deviceCardRefreshing: {
    backgroundColor: '#FFF8EE',
    borderColor: '#FFE0B2',
  },
  devicePulse: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
  },
  lowBatteryBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFB020',
    paddingVertical: 4,
    alignItems: 'center',
    zIndex: 10,
  },
  lowBatteryBarText: {
    color: '#FFFFFF',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },

  // ===== 0. 电量预警条（顶部常驻提醒）=====
  batteryAlertBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.card,
    borderLeftWidth: 4,
  },
  batteryAlertBarWarn: {
    backgroundColor: '#FFF8EE',
    borderLeftColor: '#FFB020',
  },
  batteryAlertBarDanger: {
    backgroundColor: '#FFEEEE',
    borderLeftColor: '#FF4D4F',
  },
  batteryAlertEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  batteryAlertText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  batteryAlertArrow: {
    fontSize: 22,
    color: palette.text.tertiary,
    marginLeft: 4,
  },

  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deviceEmojiWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  deviceEmoji: {
    fontSize: 30,
  },
  deviceTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  deviceCopy: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: 6,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncTimeText: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  syncRefreshBtn: {
    marginLeft: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  syncRefreshBtnText: {
    fontSize: fontSize.xs,
    color: palette.warning,
    fontWeight: fontWeight.medium,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  activityText: {
    fontSize: fontSize.xs,
    color: '#4A90D9',
    fontWeight: fontWeight.medium,
  },
  activityTimeText: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  batteryWrap: {
    marginLeft: spacing.sm,
  },
  batteryIconWrap: {
    width: 36,
    height: 56,
    borderRadius: 6,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#FFFFFF',
    paddingBottom: 2,
  },
  batteryFill: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  batteryPercent: {
    position: 'absolute',
    bottom: 4,
    fontSize: 10,
    color: palette.text.primary,
    fontWeight: fontWeight.bold,
  },
  batteryHint: {
    marginTop: spacing.sm,
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    paddingLeft: 56 + 12, // 对齐 emoji + 间距
  },
  greetingText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 6,
  },
  greetingMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  greetingMeta: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  proactiveHint: {
    fontSize: fontSize.sm,
    color: '#C2691E',
    fontWeight: fontWeight.medium,
    marginTop: 4,
  },

  // ===== 2. 进度环大卡 =====
  progressCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    ...shadow.light,
  },
  progressLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: spacing.sm,
    fontWeight: fontWeight.medium,
  },
  progressRingWrap: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  progressRingSvg: {
    position: 'absolute',
  },
  progressRingInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: palette.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  progressNumber: {
    fontSize: 32,
    fontWeight: fontWeight.bold,
    color: palette.brand,
  },
  progressTotal: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  progressHint: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 4,
    paddingHorizontal: spacing.sm,
  },
  progressLink: {
    fontSize: fontSize.xs,
    color: palette.brand,
    fontWeight: fontWeight.medium,
    marginTop: 4,
  },

  // ===== Section 通用 =====
  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    ...shadow.light,
  },

  // ===== 3. 待办习惯 =====
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.bg.subtle,
  },
  todoIcon: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  todoTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  todoTime: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 2,
  },
  todoRemindBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D0D5DD',
  },
  todoRemindBtnText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  todoRemindBtnActive: {
    backgroundColor: '#FFF7E8',
    borderColor: palette.warning,
  },
  todoRemindBtnTextActive: {
    color: palette.warning,
    fontWeight: fontWeight.semibold,
  },
  emptyDone: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  emptyDoneEmoji: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  emptyDoneTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    marginBottom: 4,
  },
  emptyDoneSub: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  emptyTodo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  emptyTodoEmoji: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  emptyTodoText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  viewMoreBtn: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.bg.subtle,
  },
  viewMoreText: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },

  // ===== 设备模拟面板（开发模式） =====
  devSheetMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  devSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  devSheetTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    textAlign: 'center',
    marginBottom: 4,
  },
  devSheetSub: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  devSheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.card,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  devSheetItemDanger: {
    backgroundColor: '#FFF1F0',
    borderColor: '#FFA39E',
  },
  devSheetItemMuted: {
    backgroundColor: '#F5F6F8',
    borderColor: '#E5E7EB',
  },
  devSheetItemEmoji: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  devSheetItemTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  devSheetItemDesc: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 2,
  },
  devSheetCancel: {
    marginTop: spacing.sm,
    paddingVertical: 12,
    borderRadius: radius.card,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  devSheetCancelText: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },

  // ===== 4. 聊天预览 =====
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  bubbleRowKid: {
    justifyContent: 'flex-start',
  },
  bubbleRowAi: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.md + 2, // 14 → 16
    paddingVertical: spacing.sm + 4,    // 8 → 12，气泡内边距增加
  },
  bubbleKid: {
    backgroundColor: '#E3F2FD', // 蓝色（孩子）
    borderBottomLeftRadius: 6,
  },
  bubbleAi: {
    backgroundColor: '#FFE0B2', // 橙色（小智）
    borderBottomRightRadius: 6,
  },
  bubbleText: {
    fontSize: 15, // 14 → 15
    lineHeight: 22,
  },
  bubbleTextKid: {
    color: '#0D47A1',
  },
  bubbleTextAi: {
    color: '#E65100',
  },
  // 童言无忌卡片（增高+20%，与待办区分明显）
  chatCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    paddingVertical: spacing.md + 2, // 14 → 14+2 = 16, 增大约 20%
    paddingHorizontal: spacing.md + 2,
    ...shadow.light,
  },
  // ===== 童言无忌标题行 + 收藏金句区（任务规范：被标记优先） =====
  quotesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quotesMore: {
    fontSize: 13,
    color: '#EA580C', // 橙红色（与收藏主题一致）
    fontWeight: '600',
  },
  favoritesBox: {
    paddingBottom: 8,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0CC',
    borderStyle: 'dashed',
  },
  favoriteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  favoriteEmoji: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 1,
  },
  favoriteContent: {
    flex: 1,
    fontSize: 14,
    color: '#7C2D12',
    lineHeight: 20,
    fontWeight: '500',
  },
  chatEmpty: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  chatEmptyEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  chatEmptyText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  chatEmptySub: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  chatEmptyBtn: {
    marginTop: spacing.md,
    backgroundColor: palette.brand,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  chatEmptyBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },

  // ===== 情绪 =====
  emotionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    paddingVertical: spacing.md + 2, // 14 → 16
    paddingHorizontal: spacing.md,
    ...shadow.light,
  },
  emotionCardEmpty: {
    backgroundColor: '#FFF7E8',
    borderLeftWidth: 4,
    borderLeftColor: palette.warning,
  },
  emotionCardFilled: {
    backgroundColor: '#FFFBF1',
    borderLeftWidth: 4,
    borderLeftColor: palette.brand,
  },
  emotionEmoji: {
    fontSize: 44, // 36 → 44，更突出
    marginRight: spacing.md,
  },
  emotionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  emotionDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 4,
  },
  emotionArrow: {
    fontSize: 24,
    color: palette.text.tertiary,
  },

  // ===== 等小明的小事 · 展开按钮 =====
  expandBtn: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.xs,
  },
  expandText: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },

  // ===== 全部完成 · 金色庆祝卡 =====
  celebrateCard: {
    backgroundColor: '#FFFBEA',
    borderWidth: 2,
    borderRadius: radius.card,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  celebrateEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  celebrateTitle: {
    fontSize: fontSize.md + 1,
    fontWeight: fontWeight.bold,
    color: '#B45309', // 暖琥珀
    textAlign: 'center',
    marginBottom: 4,
  },
  celebrateSub: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
  },
});
