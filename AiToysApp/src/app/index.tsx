/**
 * 首页 / 仪表盘
 *  - 顶部导航（Logo / 儿童切换下拉 / 通知铃铛 / 头像）
 *  - 今日概况卡片（头像 + 名字 + 日期 + 环形进度 + 情绪 + 积分）
 *  - 快捷功能入口（4 宫格）
 *  - 预警提醒横幅（有未读时显示）
 *  - 设备状态卡片
 *  - 下拉刷新
 *
 * 所有 hook 顺序固定（先 zustand / state / ref / callback，再 return）
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useAuthStore, useChildStore, useAlertStore } from '@/store';
import {
  dashboardApi,
  EMOTION_META,
  type DeviceSummary,
} from '@/api/dashboard';
import { calculateAge, type ChildListItem } from '@/api/child';
import { pointsApi } from '@/api/points';
import { alert as dialog } from '@/store/useDialogStore';
import { SkeletonCard } from '@/components/common/Skeleton';
import { PageLoading } from '@/components/common/PageLoading';
import { AlertBanner } from '@/components/common/AlertBanner';
import { useAchievementWatcher } from '@/hooks/useAchievementWatcher';
import { AchievementUnlockModal } from '@/components/common/AchievementUnlockModal';
import { useWeeklyReportStore } from '@/pages/WeeklyReport/store';

const TABS = [
  { key: 'today-checkin', label: '今日打卡', icon: '📋', route: '/habits' },
  { key: 'emotion', label: '情绪日记', icon: '📖', route: '/emotion' },
  { key: 'weekly', label: '周报', icon: '📊', route: '/reports/weekly' },
  { key: 'medal', label: '勋章墙', icon: '🏅', route: '/MedalWall' },
];

const formatToday = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${y}年${m}月${day}日 ${w}`;
};

const formatDateParam = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

// ========== 环形进度条 ==========
function RingProgress({
  progress,
  size = 92,
  strokeWidth = 8,
  trackColor = '#E5E7EB',
  color = '#007AFF',
  centerText,
  subText,
}: {
  progress: number; // 0~1
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  color?: string;
  centerText: string;
  subText?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  if (Platform.OS === 'web') {
    const r = radius;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <View style={styles.ringCenter}>
          <Text style={styles.ringText}>{centerText}</Text>
          {subText ? <Text style={styles.ringSubText}>{subText}</Text> : null}
        </View>
      </View>
    );
  }

  // 原生：用 View 模拟（用 Animated 平滑转动）
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.ringHalf,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: trackColor,
          },
        ]}
      />
      <View style={[styles.ringCenter, { width: size, height: size }]}>
        <Text style={styles.ringText}>{centerText}</Text>
        {subText ? <Text style={styles.ringSubText}>{subText}</Text> : null}
      </View>
    </View>
  );
}

// ========== 设备模式推断 ==========
function guessDeviceMode(dev: any): string {
  const h = new Date().getHours();
  if (h >= 6 && h < 19) return '日间模式';
  if (h >= 19 && h < 22) return '陪伴模式';
  return '夜间模式';
}

function buildDeviceSummary(d: any): DeviceSummary | null {
  if (!d) return null;
  return {
    id: d.id,
    deviceName: d.deviceName || d.deviceSn || '智能玩具',
    isOnline: Number(d.isOnline) === 1,
    battery: typeof d.battery === 'number' ? d.battery : undefined,
    modeLabel: `${guessDeviceMode(d)} · 习惯教练`,
  };
}

export default function HomeScreen() {
  const router = useRouter();

  // ===== hooks 集中区 =====
  const { isLoggedIn, user } = useAuthStore();
  const { children, currentChild, fetchChildren, selectChild } = useChildStore();
  // 预警：与首页中部横幅 / 我的页面 / 预警详情共用同一份 store
  const { unreadCount, fetchAlerts } = useAlertStore();
  // 周报：本周若已生成 → 显示红点提示（任务规范 #3 自动触发 → 顶部红点）
  // 注意：必须用 selector 拆出具体方法，否则 useWeeklyReportStore() 每次返回的整个
  // state 对象引用都会变，进而触发依赖它的 useEffect 进入"调用 fetchChildren →
  // set({isLoading:true}) → re-render → useEffect 重跑"的死循环。
  const hydrateWeekly = useWeeklyReportStore((s) => s.hydrate);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [switchingChild, setSwitchingChild] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  // ===== 勋章检测 =====
  const { pendingAchievement, ackAchievement } = useAchievementWatcher(currentChild?.id);

  const [habitSummary, setHabitSummary] = useState<{
    totalDue: number;
    completedCount: number;
  } | null>(null);
  const [todayPoints, setTodayPoints] = useState<number>(0);
  const [emotion, setEmotion] = useState<{
    tag: keyof typeof EMOTION_META;
    note?: string;
    recordedAt: string;
  } | null>(null);
  const [device, setDevice] = useState<DeviceSummary | null>(null);

  // ===== 加载函数 =====
  // 注意：loadAll 内部通过 getChildStore().currentChild 实时读取最新值，
  // 避免 useCallback 闭包捕获旧值（切换账号后 children/currentChild 更新时序问题）
  const loadAll = useCallback(
    async (showFullLoading = false) => {
      // 实时读取最新 currentChild，绕过闭包陷阱
      const { currentChild: liveChild } = useChildStore.getState();
      console.log('[Home loadAll] 调用, liveChild:', !!liveChild, liveChild?.name);
      if (!liveChild) {
        setLoading(false);
        return;
      }
      if (showFullLoading) setLoading(true);
      const cid = liveChild.id;
      const date = formatDateParam();
      try {
        const [stats, habit, dev, todayPts] = await Promise.all([
          dashboardApi.getDailyStats(cid, date),
          dashboardApi.getHabitSummary(cid),
          dashboardApi.getActiveDevice(cid),
          pointsApi.getTodayPoints(cid),
        ]);

        if (habit) {
          setHabitSummary({
            totalDue: habit.totalDue ?? 0,
            completedCount: habit.completedCount ?? 0,
          });
        } else {
          setHabitSummary(null);
        }

        // 情绪数据：后端 stats 可能未实现（会走 mock 给个随机情绪），
        // 优先使用情绪记录页写入的本地缓存（与 emotion/index.tsx 共享同一份 AsyncStorage），
        // 保证从情绪页保存返回后首页能立即看到。
        let localEmotion: { tag: keyof typeof EMOTION_META; note?: string; recordedAt: string } | null = null;
        try {
          const raw = await AsyncStorage.getItem(`@emotion_records_${cid}`);
          if (raw) {
            const list = JSON.parse(raw) as Array<{
              tag: keyof typeof EMOTION_META;
              note?: string;
              recordedAt: string;
            }>;
            const todayStr = date;
            localEmotion =
              list.find((r) => (r.recordedAt ?? '').slice(0, 10) === todayStr) ?? null;
          }
        } catch {
          /* ignore */
        }

        if (stats) {
          setTodayPoints(stats.todayPoints ?? todayPts ?? 0);
          // 本地有今日情绪记录就以本地为准；否则用后端返回
          setEmotion(localEmotion ?? stats.emotion ?? null);
        } else {
          // 接口未实现时使用今日积分
          setTodayPoints(todayPts ?? habit?.totalPoints ?? 0);
          setEmotion(localEmotion);
        }

        setDevice(buildDeviceSummary(dev));
        // 预警：与中部横幅 / 我的页面 / 详情页共用同一份 store
        // 拉取后 store 内的 unreadCount 自动更新，UI 自动重渲
        await fetchAlerts(cid);
      } catch (e) {
        console.error('[Home] loadAll error', e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchAlerts]
  );

  // 初始化拉取儿童列表（每次 isLoggedIn 变为 true 时触发，切换账号也走这里）
  // 关键：hydrateWeekly 是稳定函数引用（zustand 方法不变），不会引发死循环。
  // 再加一个 ref 守护：如果上一次请求还没结束就不重复触发，避免极短间隔的双重拉取。
  const fetchingRef = useRef(false);
  useEffect(() => {
    if (isLoggedIn) {
      if (fetchingRef.current) return;
      fetchingRef.current = true;
      Promise.resolve(fetchChildren())
        .catch(() => {})
        .finally(() => {
          fetchingRef.current = false;
        });
      // 加载周报数据，让红点能正确显示
      hydrateWeekly();
    }
  }, [isLoggedIn, fetchChildren, hydrateWeekly]);

  // 默认选中第一个孩子
  useEffect(() => {
    if (children.length > 0 && !currentChild) {
      selectChild(children[0].id);
    }
  }, [children, currentChild, selectChild]);

  // 切换儿童时刷新数据
  useEffect(() => {
    if (currentChild) {
      loadAll(true);
    }
  }, [currentChild, loadAll]);

  // 从其他页面返回时（例如情绪记录页保存后返回），重新刷新一次，确保情绪数据同步
  useFocusEffect(
    useCallback(() => {
      if (currentChild) {
        loadAll(false);
      }
    }, [currentChild, loadAll])
  );

  // ===== 操作 =====
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll(false);
  }, [loadAll]);

  const handleSelectChild = useCallback(
    async (child: ChildListItem) => {
      setSwitcherOpen(false);
      setSwitchingChild(true);
      try {
        await selectChild(child.id);
      } finally {
        setSwitchingChild(false);
      }
    },
    [selectChild]
  );

  const navigateLogin = useCallback(() => {
    router.push('/Login');
  }, [router]);

  const goProfile = useCallback(() => {
    if (currentChild) {
      router.push(`/children/profile?id=${currentChild.id}` as any);
    }
  }, [currentChild, router]);

  const goAlerts = useCallback(() => {
    if (currentChild) router.push('/alerts' as any);
  }, [currentChild, router]);

  const habitProgress = useMemo(() => {
    if (!habitSummary || habitSummary.totalDue === 0) return 0;
    return habitSummary.completedCount / habitSummary.totalDue;
  }, [habitSummary]);

  // 周报是否有未读（红点）
  const hasUnreadReport = useWeeklyReportStore((s) => s.hasUnreadReport);
  const markReadWeekly = useWeeklyReportStore((s) => s.markRead);
  const weeklyHasUnread = currentChild ? hasUnreadReport(currentChild.id) : false;

  const ageLabel = useMemo(() => {
    if (!currentChild?.birthDate) return '';
    const age = calculateAge(currentChild.birthDate);
    return age > 0 ? `${age}岁` : '';
  }, [currentChild]);

  // ===== DEBUG: 渲染时打印关键状态 =====
  // ===== 空态：未登录 =====
  if (!isLoggedIn) {
    return (
      <View style={styles.fullCenter}>
        <Text style={styles.emptyEmoji}>🔐</Text>
        <Text style={styles.emptyText}>请先登录查看孩子的今日概况</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={navigateLogin}>
          <Text style={styles.primaryBtnText}>去登录</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ===== 空态：没有孩子 =====
  if (children.length === 0 && !loading) {
    return (
      <View style={styles.fullCenter}>
        <Text style={styles.emptyEmoji}>👶</Text>
        <Text style={styles.emptyText}>还没有添加任何孩子</Text>
        <Text style={styles.emptySubText}>添加孩子后即可查看今日概况</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push('/ChildManage')}
        >
          <Text style={styles.primaryBtnText}>添加孩子</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ===== 加载骨架 =====
  if (loading && !currentChild) {
    return (
      <View style={styles.fullCenter}>
        <SkeletonCard count={3} />
      </View>
    );
  }

  // ===== DEBUG: 显示当前状态（开发时用）=====
  if (!currentChild) {
    return (
      <View style={styles.fullCenter}>
        <Text style={styles.emptyEmoji}>🐛</Text>
        <Text style={styles.emptyText}>首页数据加载异常</Text>
        <Text style={styles.emptySubText}>
          isLoggedIn: {String(isLoggedIn)}{'\n'}
          children: {children.length}{'\n'}
          currentChild: {currentChild ? currentChild.name : 'null'}{'\n'}
          loading: {String(loading)}
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={fetchChildren}>
          <Text style={styles.primaryBtnText}>重试加载</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ====== 顶部导航 ====== */}
        <View style={styles.appBar}>
          <View style={styles.appBarLeft}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>🤖</Text>
            </View>
            <Text style={styles.appName}>AiToys</Text>
          </View>

          <TouchableOpacity
            style={styles.childSwitcher}
            onPress={() => setSwitcherOpen(true)}
            disabled={loading}
          >
            <Text style={styles.childSwitcherName} numberOfLines={1}>
              {currentChild?.name ?? '选择孩子'}
            </Text>
            <Text style={styles.childSwitcherArrow}>▼</Text>
          </TouchableOpacity>

          <View style={styles.appBarRight}>
            <TouchableOpacity style={styles.bellBtn} onPress={goAlerts}>
              <Text style={styles.bellIcon}>🔔</Text>
              {unreadCount > 0 ? (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {unreadCount > 9 ? '9+' : String(unreadCount)}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/ProfileCenter')}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>
                  {user?.nickname?.[0]?.toUpperCase() ||
                    user?.username?.[0]?.toUpperCase() ||
                    'U'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ====== 今日概况卡片 ====== */}
        <View style={styles.todayCard}>
          <View style={styles.todayHeader}>
            <View style={styles.childRow}>
              <View style={styles.childAvatar}>
                <Text style={styles.childAvatarEmoji}>
                  {currentChild?.avatar ? '' : '🧒'}
                </Text>
                {currentChild?.avatar ? (
                  <Text style={styles.childAvatarEmoji}>📸</Text>
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.childName}>
                  {currentChild?.name ?? '小宝贝'}
                </Text>
                <Text style={styles.childMeta}>
                  {ageLabel || '未填生日'}
                </Text>
              </View>
              <TouchableOpacity onPress={goProfile} hitSlop={8}>
                <Text style={styles.detailLink}>详情 ›</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.todayDate}>{formatToday()}</Text>
          </View>

          <View style={styles.todayStats}>
            {/* 打卡进度 */}
            <View style={styles.statItem}>
              <RingProgress
                progress={habitProgress}
                color="#007AFF"
                trackColor="#E6F0FF"
                centerText={
                  habitSummary
                    ? `${habitSummary.completedCount}/${habitSummary.totalDue}`
                    : '0/0'
                }
                subText="已完成"
              />
              <Text style={styles.statLabel}>今日打卡</Text>
            </View>

            <View style={styles.statDivider} />

            {/* 情绪 */}
            <TouchableOpacity
              style={styles.statItem}
              onPress={() => router.push('/emotion')}
            >
              {emotion ? (
                <>
                  <Text
                    style={[
                      styles.emotionEmoji,
                      { backgroundColor: EMOTION_META[emotion.tag].color + '33' },
                    ]}
                  >
                    {EMOTION_META[emotion.tag].emoji}
                  </Text>
                  <Text style={styles.emotionLabel}>
                    {EMOTION_META[emotion.tag].label}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.emotionEmpty}>
                    <Text style={styles.emotionEmptyEmoji}>😐</Text>
                  </View>
                  <Text style={styles.emotionLabel}>暂无记录</Text>
                </>
              )}
              <Text style={styles.statLabel}>今日情绪</Text>
              <Text style={styles.tapHint}>点击记录 ›</Text>
            </TouchableOpacity>

            <View style={styles.statDivider} />

            {/* 积分 */}
            <View style={styles.statItem}>
              <Text style={styles.pointsEmoji}>⭐</Text>
              <Text style={styles.pointsValue}>+{todayPoints}</Text>
              <Text style={styles.statLabel}>今日积分</Text>
            </View>
          </View>
        </View>

        {/* ====== 预警横幅（统一组件：与我的页面、详情页共用同一 store） ====== */}
        <AlertBanner />

        {/* ====== 快捷入口 ====== */}
        <View style={styles.quickGrid}>
          {TABS.map((t) => {
            // 周报有未读 → 显示红点
            const showBadge = t.key === 'weekly' && weeklyHasUnread;
            return (
              <TouchableOpacity
                key={t.key}
                style={styles.quickItem}
                onPress={() => {
                  if (t.route) router.push(t.route as any);
                  else
                    dialog.alert('提示', `${t.label}功能开发中，敬请期待`);
                  // 进入周报后标记已读（避免红点常驻）
                  if (t.key === 'weekly' && currentChild) {
                    markReadWeekly(currentChild.id);
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={styles.quickIconWrap}>
                  <Text style={styles.quickIcon}>{t.icon}</Text>
                  {showBadge ? <View style={styles.quickBadge} /> : null}
                </View>
                <Text style={styles.quickLabel}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ====== 设备状态卡片 ====== */}
        {device ? (
          <TouchableOpacity
            style={styles.deviceCard}
            onPress={() => router.push('/DeviceBind')}
            activeOpacity={0.85}
          >
            <View style={styles.deviceHeader}>
              <View style={styles.deviceTitleRow}>
                <Text style={styles.deviceName}>{device.deviceName}</Text>
              </View>
              <View style={styles.deviceStatusRow}>
                <View
                  style={[
                    styles.onlineDot,
                    { backgroundColor: device.isOnline ? '#34C759' : '#FF3B30' },
                  ]}
                />
                <Text style={[
                  styles.onlineText,
                  { color: device.isOnline ? '#34C759' : '#FF3B30' }
                ]}>
                  {device.isOnline ? '在线' : '离线'}
                </Text>
              </View>
            </View>
            <View style={styles.deviceBody}>
              <View style={styles.deviceBadge}>
                <Text style={styles.deviceBadgeText}>{device.modeLabel}</Text>
              </View>
              {typeof device.battery === 'number' ? (
                <View style={styles.batteryRow}>
                  <Text style={styles.batteryIcon}>🔋</Text>
                  <Text style={styles.batteryText}>{device.battery}%</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.deviceArrow}>›</Text>
          </TouchableOpacity>
        ) : null}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* ====== 儿童切换下拉 ====== */}
      <Modal
        visible={switcherOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSwitcherOpen(false)}
      >
        <Pressable
          style={styles.modalMask}
          onPress={() => setSwitcherOpen(false)}
        >
          <View style={styles.switcherSheet}>
            <View style={styles.switcherHandle} />
            <Text style={styles.switcherTitle}>切换孩子</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {children.map((c) => {
                const active = currentChild?.id === c.id;
                const age = c.age ?? calculateAge(c.birthDate);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.switcherRow,
                      active && styles.switcherRowActive,
                    ]}
                    onPress={() => handleSelectChild(c)}
                  >
                    <View style={styles.switcherAvatar}>
                      <Text style={styles.switcherAvatarText}>
                        {c.childName?.[0] ?? '孩'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switcherName}>{c.childName}</Text>
                      <Text style={styles.switcherMeta}>
                        {age > 0 ? `${age}岁` : '未填生日'} ·{' '}
                        {c.boundDevices ?? 0}台设备
                      </Text>
                    </View>
                    {active ? (
                      <Text style={styles.switcherCheck}>✓</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={styles.switcherAdd}
                onPress={() => {
                  setSwitcherOpen(false);
                  router.push('/ChildManage');
                }}
              >
                <Text style={styles.switcherAddIcon}>＋</Text>
                <Text style={styles.switcherAddText}>添加新孩子</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <PageLoading visible={switchingChild} text="切换中..." />

      {/* 勋章解锁弹窗 */}
      <AchievementUnlockModal
        achievement={pendingAchievement}
        onClose={ackAchievement}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },
  scroll: { paddingBottom: 24 },

  fullCenter: {
    flex: 1,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#0F172A', marginBottom: 6, fontWeight: '600' },
  emptySubText: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
  primaryBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  // ===== App Bar =====
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#F2F4F7',
  },
  appBarLeft: { flexDirection: 'row', alignItems: 'center' },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 18 },
  appName: { fontSize: 17, fontWeight: '700', marginLeft: 6, color: '#0F172A' },

  childSwitcher: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 8,
    maxWidth: 180,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(15, 23, 42, 0.08)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
      },
    }),
  },
  childSwitcherName: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
    maxWidth: 130,
  },
  childSwitcherArrow: {
    fontSize: 10,
    color: '#6B7280',
    marginLeft: 6,
  },

  appBarRight: { flexDirection: 'row', alignItems: 'center' },
  bellBtn: { padding: 4, marginRight: 8, position: 'relative' },
  bellIcon: { fontSize: 22 },
  bellBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF9500',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  // ===== 今日概况 =====
  todayCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      web: { boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
      },
    }),
  },
  todayHeader: { marginBottom: 16 },
  childRow: { flexDirection: 'row', alignItems: 'center' },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  childAvatarEmoji: { fontSize: 22 },
  childName: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  childMeta: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  detailLink: { fontSize: 13, color: '#007AFF', fontWeight: '500' },
  todayDate: {
    fontSize: 12,
    color: '#9AA3B2',
    marginTop: 6,
    textAlign: 'right',
  },

  todayStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#E5E7EB',
  },
  statLabel: {
    fontSize: 11,
    color: '#9AA3B2',
    marginTop: 6,
  },

  ringHalf: { position: 'absolute' },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  ringSubText: { fontSize: 10, color: '#9AA3B2', marginTop: 1 },

  emotionEmoji: {
    fontSize: 28,
    width: 52,
    height: 52,
    borderRadius: 26,
    textAlign: 'center',
    lineHeight: 52,
  },
  emotionEmpty: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emotionEmptyEmoji: { fontSize: 26 },
  emotionLabel: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
    marginTop: 4,
  },
  tapHint: {
    fontSize: 10,
    color: '#007AFF',
    marginTop: 2,
  },

  pointsEmoji: { fontSize: 28, marginBottom: 4 },
  pointsValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF9500',
  },

  // ===== 快捷入口 =====
  quickGrid: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 8,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  quickIconWrap: {
    position: 'relative',
  },
  quickBadge: {
    position: 'absolute',
    top: -2,
    right: -6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  quickIcon: { fontSize: 28, marginBottom: 4 },
  quickLabel: { fontSize: 12, color: '#0F172A' },

  // ===== 设备卡 =====
  deviceCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 14,
    position: 'relative',
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  deviceTitleRow: { flexDirection: 'row', alignItems: 'center' },
  deviceName: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  deviceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  onlineDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
  onlineText: { fontSize: 12, fontWeight: '500' },
  deviceArrow: {
    position: 'absolute',
    right: 0,
    top: 14,
    fontSize: 18,
    color: '#9AA3B2',
  },
  deviceBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deviceBadge: {
    backgroundColor: '#E8F2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  deviceBadgeText: { fontSize: 12, color: '#007AFF', fontWeight: '600' },
  batteryRow: { flexDirection: 'row', alignItems: 'center' },
  batteryIcon: { fontSize: 14, marginRight: 4 },
  batteryText: { fontSize: 13, color: '#0F172A', fontWeight: '600' },

  // ===== 切换面板 =====
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  switcherSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  switcherHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  switcherTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    paddingVertical: 12,
  },
  switcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  switcherRowActive: { backgroundColor: '#E8F2FF' },
  switcherAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  switcherAvatarText: { fontSize: 16, fontWeight: '600', color: '#FF9500' },
  switcherName: { fontSize: 15, color: '#0F172A', fontWeight: '600' },
  switcherMeta: { fontSize: 12, color: '#9AA3B2', marginTop: 2 },
  switcherCheck: { fontSize: 18, color: '#007AFF', fontWeight: '700' },
  switcherAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  switcherAddIcon: {
    fontSize: 18,
    color: '#007AFF',
    marginRight: 6,
    fontWeight: '700',
  },
  switcherAddText: { fontSize: 14, color: '#007AFF', fontWeight: '600' },
});