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
import Svg, { Circle } from 'react-native-svg';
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
import { palette, shadow, radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useAuthStore, useChildStore, useAlertStore } from '@/store';
import { homeStyles as styles } from './styles';
import {
  dashboardApi,
  EMOTION_META,
  type DeviceSummary,
} from '@/api/dashboard';
import { calculateAge, type ChildListItem } from '@/api/child';
import { pointsApi } from '@/api/points';
import { alert as dialog } from '@/store/useDialogStore';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { SkeletonCard } from '@/components/common/Skeleton';
import { PageLoading } from '@/components/common/PageLoading';
import { AlertBanner } from '@/components/common/AlertBanner';
import { useAchievementWatcher } from '@/hooks/useAchievementWatcher';
import { AchievementUnlockModal } from '@/components/common/AchievementUnlockModal';
import { useWeeklyReportStore } from '@/pages/WeeklyReport/store';
import { useSessionList } from '@/pages/Chat/hooks/useSessionList';
import { useMessages } from '@/pages/Chat/hooks/useMessages';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { formatToday, formatDateParam } from '@/utils/homeUtils';

const TABS = [
  { key: 'growth', label: '成长档案', icon: '🌱', route: '/growth' },
  { key: 'today-checkin', label: '今日打卡', icon: '📋', route: '/habits' },
  { key: 'emotion', label: '情绪日记', icon: '📖', route: '/emotion' },
  { key: 'weekly', label: '周报', icon: '📊', route: '/reports/weekly' },
  { key: 'weekly-history', label: '历史周报', icon: '📜', route: '/reports/history' },
  { key: 'medal', label: '勋章墙', icon: '🏅', route: '/MedalWall' },
];

// ========== 环形进度条（SVG 实现，跨平台一致）==========
function RingProgress({
  progress,
  size = 92,
  strokeWidth = 8,
  trackColor = palette.border.default,
  color = palette.calm,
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
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clampedProgress);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        {/* 背景轨道 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* 进度弧 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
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

// ============ 子组件：今日主动沟通提示 ============
/**
 * 「活人感」——家长应该看到"今天小智主动问候了 N 次"
 * 即使是 0 次也展示，让家长感知到「主动沟通」这条线索。
 */
function ProactiveHint({ childId }: { childId: number | null }) {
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

// ============ 子组件：童言无忌预览 ============
function QuotesPreview({ childId }: { childId: number | null }) {
  const { list: sessionList } = useSessionList(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages: latestMessages } = useMessages(latestSessionId, childId);
  const { byChild: quotesByChild, hydrate: hydrateQuotes } = useFavoriteQuoteStore();

  // 进入页面时拉取收藏（用于标记的实时同步）
  React.useEffect(() => {
    hydrateQuotes();
  }, [hydrateQuotes]);

  const favoriteQuotes = React.useMemo(() => {
    if (!childId) return [];
    return (quotesByChild[childId] ?? [])
      .slice()
      .sort((a, b) => (a.markedAt < b.markedAt ? 1 : -1));
  }, [quotesByChild, childId]);

  const previewMessages = React.useMemo(
    () => (latestMessages ?? []).slice(-2).reverse(),
    [latestMessages],
  );

  if (favoriteQuotes.length === 0 && previewMessages.length === 0) {
    return (
      <View style={styles.quotesEmpty}>
        <Text style={styles.quotesEmptyEmoji}>🌱</Text>
        <Text style={styles.quotesEmptyText}>今天还没和小智说悄悄话</Text>
        <Text style={styles.quotesEmptySub}>聊聊天，有趣对话会出现在这里 ✨</Text>
      </View>
    );
  }

  return (
    <View>
      {favoriteQuotes.slice(0, 2).map((q) => (
        <View key={q.id} style={styles.quoteRow}>
          <Text style={styles.quoteEmoji}>❤️</Text>
          <Text style={styles.quoteContent} numberOfLines={2}>"{q.content}"</Text>
        </View>
      ))}
      {previewMessages.map((m) => {
        const isKid = m.role === 'user';
        return (
          <View
            key={m.id}
            style={[styles.bubbleRow, isKid ? styles.bubbleKid : styles.bubbleAi]}
          >
            <View style={[styles.bubble, isKid ? styles.bubbleKidBg : styles.bubbleAiBg]}>
              <Text style={[styles.bubbleText, isKid ? styles.bubbleKidText : styles.bubbleAiText]}>
                {isKid ? '👶 ' : '🧸 '}
                {m.content}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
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
    if (currentChild) router.push('/alerts/center' as any);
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
        <View style={styles.emptyIconCircle}>
          <Text style={styles.emptyEmoji}>🤖</Text>
        </View>
        <Text style={styles.emptyTitle}>欢迎来到小智的世界</Text>
        <Text style={styles.emptyText}>
          登录后，和孩子一起开启温暖的成长之旅吧
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={navigateLogin}>
          <Text style={styles.primaryBtnText}>开始旅程</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ===== 空态：没有孩子 =====
  if (children.length === 0 && !loading) {
    return (
      <View style={styles.fullCenter}>
        <View style={styles.emptyIconCircle}>
          <Text style={styles.emptyEmoji}>👶</Text>
        </View>
        <Text style={styles.emptyTitle}>还没有添加小宝贝</Text>
        <Text style={styles.emptySubText}>
          添加孩子后，小智就能陪伴他/她成长啦
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push('/ChildManage')}
        >
          <Text style={styles.primaryBtnText}>✨ 添加孩子</Text>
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
              <TouchableOpacity onPress={() => router.push('/growth')} hitSlop={8}>
                <Text style={styles.detailLink}>成长档案 ›</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.todayDate}>{formatToday()}</Text>
          </View>

          <View style={styles.todayStats}>
            {/* 打卡进度 */}
            <View style={styles.statItem}>
              <RingProgress
                progress={habitProgress}
                color={palette.calm}
                trackColor={palette.calmLight}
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

        {/* ====== 快捷入口（卡片式设计）=====*/}
        <View style={styles.quickGrid}>
          {TABS.map((t) => {
            // 周报有未读 → 显示红点
            const showBadge = t.key === 'weekly' && weeklyHasUnread;
            // 打卡进度
            const isHabit = t.key === 'today-checkin';
            // 情绪状态
            const isEmotion = t.key === 'emotion';
            const hasEmotion = !!emotion;

            // 卡片背景色
            const cardBgMap: Record<string, string> = {
              'today-checkin': '#FFF7F0',
              'emotion': hasEmotion ? '#F0F7FF' : '#FFF7E8',
              'weekly': '#F5F0FF',
              'medal': '#F0FFF7',
            };
            const cardBg = cardBgMap[t.key] || '#F8F8F8';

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
                activeOpacity={0.75}
              >
                <View style={[styles.quickIconWrap, { backgroundColor: cardBg }]}>
                  <Text style={styles.quickIcon}>{t.icon}</Text>
                  {showBadge ? <View style={styles.quickBadge} /> : null}
                </View>
                <Text style={styles.quickLabel}>{t.label}</Text>

                {/* 打卡进度条 */}
                {isHabit && habitSummary && habitSummary.totalDue > 0 && (
                  <View style={styles.quickProgress}>
                    <View
                      style={[
                        styles.quickProgressFill,
                        {
                          width: `${habitProgress * 100}%`,
                          backgroundColor: habitProgress >= 1 ? palette.success : palette.brand,
                        },
                      ]}
                    />
                  </View>
                )}
                {isHabit && habitSummary && (
                  <Text style={styles.quickSubLabel}>
                    {habitSummary.completedCount}/{habitSummary.totalDue} 完成
                  </Text>
                )}

                {/* 情绪状态 */}
                {isEmotion && (
                  <Text style={styles.quickSubLabel}>
                    {hasEmotion ? '已记录' : '点击记录'}
                  </Text>
                )}

                {/* 周报状态 */}
                {t.key === 'weekly' && (
                  <Text style={styles.quickSubLabel}>
                    {weeklyHasUnread ? '有新周报' : '查看历史'}
                  </Text>
                )}

                {/* 勋章状态 */}
                {t.key === 'medal' && (
                  <Text style={styles.quickSubLabel}>我的勋章</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ====== P0-2 电量预警条（顶部常驻提醒）====== */}
        {device && device.isOnline && typeof device.battery === 'number' && device.battery > 0 && device.battery <= 30 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/DeviceBind')}
            style={[
              styles.batteryAlertBar,
              device.battery <= 20 ? styles.batteryAlertBarDanger : styles.batteryAlertBarWarn,
            ]}
          >
            <Text style={styles.batteryAlertEmoji}>🔋</Text>
            <Text style={styles.batteryAlertText}>
              {device.battery <= 20
                ? `小智电量仅剩 ${device.battery}%，请尽快充电！`
                : `小智电量偏低（${device.battery}%），记得抽空充电哦`}
            </Text>
            <Text style={styles.batteryAlertArrow}>›</Text>
          </TouchableOpacity>
        ) : null}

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
                    { backgroundColor: device.isOnline ? palette.success : palette.danger },
                  ]}
                />
                <Text style={[
                  styles.onlineText,
                  { color: device.isOnline ? palette.success : palette.danger }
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

        {/* ====== P0-4 主动沟通提示 ====== */}
        <View style={styles.proactiveHintBox}>
          <ProactiveHint childId={currentChild?.id ?? null} />
        </View>

        {/* ====== P0-3 童言无忌预览 ====== */}
        <View style={styles.quotesSection}>
          <Text style={styles.quotesSectionTitle}>❤️ 童言无忌 · 今天小明说了啥？</Text>
          <View style={styles.quotesCard}>
            <QuotesPreview childId={currentChild?.id ?? null} />
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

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

