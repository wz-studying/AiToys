/**
 * TodayTab
 *
 * 今日打卡 Tab
 * - 顶部：日期 + 进度卡片
 * - 中部：任务列表（TaskItem）
 * - 空状态：ScenarioEmpty
 * - 加载：Skeleton
 * - 打卡成功后触发 CheckinCelebration
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - 任务数据来源：GET /api/habit/today → habit_task LEFT JOIN habit_record
 *  - 进度数据：completionRate = COUNT(DISTINCT is_finish=true) / COUNT(DISTINCT task_id)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { habitStyles } from '../styles';
import { useTodayCheckin } from '../hooks/useTodayCheckin';
import { TaskItem } from '../components/taskItem';
import { SkeletonList } from '@/components/common/skeleton';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import {
  CheckinCelebration,
  useCheckinCelebration,
} from '@/components/common/checkinCelebration';
import { HABIT, EMPTY, MSG } from '@/constants/messages';
import { toast } from '@/store/useToastStore';
import { useChildStore, usePointsStore, useAlertStore } from '@/store';
import { useFloatingPoints } from '@/components/floatingScoreProvider';
import { notifyHabitCompleted } from '@/services/notification/notifiers';
import { habitSortByUrgency } from '@/utils/habitSortUtils';
import { useEmotion } from '../hooks/useEmotion';
import { useMonthCalendar } from '../hooks/useMonthCalendar';
import { useWeekComparison } from '../hooks/useWeekComparison';
import { EmotionRecordModal } from '../components/emotionRecordModal';
import { ProgressRing } from '../components/progressRing';
import { PressableScale } from '@/components/common/pressableScale';
import { EMOTION_META, type EmotionType } from '../components/emotionMeta';
// 积分相关 hook（从原 Points Tab 移入）
import { usePointsOverview } from '@/app/points/hooks/usePointsOverview';
import { usePointsTrend } from '@/app/points/hooks/usePointsTrend';
import { TrendChart } from '@/app/points/components/trendChart';
import { formatPoints } from '@/app/points/utils';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}
function formatHeaderDate(): string {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS[d.getDay()]}`;
}

export interface TodayTabProps {
  childId?: number | null;
}

/**
 * 变化徽章：本周 vs 上周对比
 * - improve (change > 0): 绿色 ↑X%
 * - same (change === 0): 灰色 "持平"
 * - decline (change < 0): 橙色 ↓X%
 *
 * 仅当有"上周数据"且不是 100% 进步时显示"持平"
 */
function ChangeBadge({
  change,
  verdict,
}: {
  change: number;
  verdict: 'improve' | 'same' | 'decline';
}) {
  if (change === 0) {
    return (
      <View style={[habitStyles.changeBadge, habitStyles.changeBadgeSame]}>
        <Text style={[habitStyles.changeBadgeText, { color: '#8E8E93' }]}>持平</Text>
      </View>
    );
  }
  if (verdict === 'improve') {
    return (
      <View style={[habitStyles.changeBadge, habitStyles.changeBadgeImprove]}>
        <Text style={[habitStyles.changeBadgeText, { color: '#34C759' }]}>↑{change}%</Text>
      </View>
    );
  }
  return (
    <View style={[habitStyles.changeBadge, habitStyles.changeBadgeDecline]}>
      <Text style={[habitStyles.changeBadgeText, { color: '#FF8A65' }]}>↓{Math.abs(change)}%</Text>
    </View>
  );
}

/**
 * 积分数字滚动动画
 * 打卡加分后，数字从旧值平滑过渡到新值
 */
function AnimatedNumberDisplay({ value, style }: { value: number; style?: any }) {
  const animValue = useRef(new Animated.Value(0)).current;
  const displayRef = useRef(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (value === displayRef.current) return;
    animValue.setValue(displayRef.current);
    const listener = animValue.addListener(({ value: v }) => {
      displayRef.current = Math.round(v);
      setDisplay(Math.round(v));
    });
    Animated.timing(animValue, {
      toValue: value,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => animValue.removeListener(listener));
    return () => animValue.removeListener(listener);
  }, [value, animValue]);

  return <Text style={[style]}>{formatPoints(display)}</Text>;
}

/**
 * 激励文案（任务规范 #4）
 * 仅当本周对比上周有数据时才显示
 */
function EncouragementLine({
  change,
  verdict,
}: {
  change: number;
  verdict: 'improve' | 'same' | 'decline';
}) {
  let text: string;
  let color: string;
  if (verdict === 'improve' && change > 10) {
    text = '🎉 本周进步很大！小明越来越棒了！';
    color = '#34C759'; // 绿
  } else if (verdict === 'improve') {
    text = '🌟 继续保持，每天进步一点点！';
    color = '#52C41A'; // 浅绿
  } else if (verdict === 'same') {
    text = '💪 稳定发挥，坚持就是胜利！';
    color = '#8E8E93'; // 灰
  } else {
    text = '🌱 没关系，下周我们一起加油！';
    color = '#FF8A65'; // 温暖橙（不是红色，温和）
  }
  return (
    <View style={habitStyles.encourageRow}>
      <Text style={[habitStyles.encourageText, { color }]}>{text}</Text>
    </View>
  );
}

export function TodayTab({ childId }: TodayTabProps) {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { addPoints, addLocalTransaction } = usePointsStore();
  const { markHabitAlertsResolved } = useAlertStore();
  const { showPoints } = useFloatingPoints();
  const { data, loading, refreshing, refresh, submitCheckin } = useTodayCheckin(childId);

  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [emotionModalOpen, setEmotionModalOpen] = useState(false);

  // ===== 进度数据（内联计算，避免条件性 hooks） =====
  const completed = data?.completedCount ?? 0;
  const total = data?.totalDue ?? 0;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // ===== 统计概览数据 =====
  const { data: monthData } = useMonthCalendar(childId);
  const { thisWeek, lastWeek, change, verdict } = useWeekComparison(childId);

  // ===== 积分数据（从原积分 Tab 移入） =====
  const { overview } = usePointsOverview(childId);
  const { trend, loading: trendLoading } = usePointsTrend(childId, 7);
  const [rulesVisible, setRulesVisible] = useState(false);
  const availablePoints = overview?.availablePoints ?? 0;
  const totalPoints = overview?.totalPoints ?? 0;
  const usedPoints = overview?.usedPoints ?? 0;

  // ===== 连续打卡天数（从月日历倒推：今天向前数连续完成天数） =====
  const streakDays = useMemo(() => {
    const days = monthData?.days ?? [];
    let streak = 0;
    // days 可能按日期升序；按日期降序取（从最新一天向过去数）
    const sorted = [...days].sort((a, b) => b.date.localeCompare(a.date));
    for (const d of sorted) {
      if (d.status === 'completed' || d.status === 'partial') {
        streak += 1;
      } else if (d.status === 'future') {
        continue; // 未来日期跳过
      } else {
        break;
      }
    }
    return streak;
  }, [monthData?.days]);

  // ===== 今日情绪 =====
  const { today: todayEmotion, refresh: refreshEmotion, submit: submitEmotion } =
    useEmotion(childId);
  const todayEmotionMeta = todayEmotion
    ? EMOTION_META[todayEmotion.emotionType as EmotionType]
    : null;

  const {
    isVisible,
    show,
    props: celebrationProps,
  } = useCheckinCelebration();

  const headerDate = useMemo(() => formatHeaderDate(), []);

  const handleCheckin = useCallback(
    async (
      taskId: number,
      taskName: string,
      encouragement: string | undefined,
      rewardPoints: number,
    ) => {
      if (submittingId !== null) return;
      setSubmittingId(taskId);
      try {
        await submitCheckin(taskId);
        // 触发激励动画（加分弹窗）
        show({
          phrase: encouragement ?? '太棒了，今天又完成一项任务',
          points: rewardPoints,
        });
        toast.checkin(MSG.CheckinSuccess(rewardPoints), rewardPoints);

        // ===== 触发积分飘字 =====
        // 1) 基础积分
        showPoints(rewardPoints);

        // 2) 推送通知（任务规范：习惯完成通知）
        //    仅在 App 不在前台时或首次弹出时由 NotificationHost 触发；
        //    这里显式触发，确保家长能在通知中心看到
        void notifyHabitCompleted({
          habitId: String(taskId),
          habitName: taskName,
          habitIcon: undefined,
          childName: currentChild?.name ?? '孩子',
          points: rewardPoints,
          streak: streakDays,
        });

        // 2) 连续打卡额外奖励（任务规范：连续7天+20，连续30天+50）
        // streakDays 是"今天向前"数完成的连续天数，包含今天；本次打卡刚完成 → 触发时 streakDays 已包含今天
        if (streakDays === 7) {
          setTimeout(() => {
            showPoints(20);
            toast.success('连续打卡 7 天，额外奖励 +20 ✨');
          }, 600);
        } else if (streakDays === 30) {
          setTimeout(() => {
            showPoints(50);
            toast.success('连续打卡 30 天，额外奖励 +50 🎉');
          }, 600);
        }

        // 同步积分到 store，积分页能立即看到分数变化
        const targetChildId = childId ?? currentChild?.id ?? null;
        if (targetChildId) {
          // 1) 基础积分
          void addPoints(
            targetChildId,
            rewardPoints,
            `完成任务：${taskName}`,
          );
          addLocalTransaction({
            childId: targetChildId,
            amount: rewardPoints,
            type: 'TASK_REWARD',
            remark: `完成任务：${taskName}`,
          });

          // 2) 连续打卡奖励也要写入 store + 流水（避免下次进入时丢失）
          if (streakDays === 7) {
            setTimeout(() => {
              void addPoints(targetChildId, 20, '连续打卡 7 天奖励');
              addLocalTransaction({
                childId: targetChildId,
                amount: 20,
                type: 'ACHIEVEMENT_BONUS',
                remark: '连续打卡 7 天奖励',
              });
            }, 600);
          } else if (streakDays === 30) {
            setTimeout(() => {
              void addPoints(targetChildId, 50, '连续打卡 30 天奖励');
              addLocalTransaction({
                childId: targetChildId,
                amount: 50,
                type: 'ACHIEVEMENT_BONUS',
                remark: '连续打卡 30 天奖励',
              });
            }, 600);
          }

          // 习惯类预警（习惯缺失 / 坐姿）自动标记为已读 + 已处理
          // 这样返回预警列表/首页时，banner / 角标会同步减少
          void markHabitAlertsResolved();
        }
      } catch {
        toast.error(MSG.CheckinFailed);
      } finally {
        setSubmittingId(null);
      }
    },
    [
      submittingId,
      submitCheckin,
      show,
      streakDays,
      childId,
      currentChild?.id,
      addPoints,
      addLocalTransaction,
      markHabitAlertsResolved,
      showPoints,
    ],
  );

  // 智能排序：已完成沉底、紧急度优先（复用 habitSortByUrgency）
  // ⚠️ 必须在所有早返回之前调用，否则会违反 hook 规则
  const tasks = data?.tasks ?? [];
  const sortedTasks = useMemo(
    () =>
      habitSortByUrgency(
        tasks.map(t => ({
          id: t.id as unknown as string,
          time: t.remindTime,
          status: (t.checkInStatus === 'completed' ? 'done' : 'todo') as
            | 'done'
            | 'todo',
        })),
      ).map(item => tasks.find(t => t.id === (item.id as unknown as number))!)
        .filter(Boolean),
    [tasks],
  );

  // ===== Loading =====
  if (loading) {
    return (
      <View style={habitStyles.container}>
        <View style={habitStyles.dateRow}>
          <Text style={habitStyles.dateText}>{headerDate}</Text>
        </View>
        <View style={habitStyles.progressCard}>
          <SkeletonList rows={2} rowHeight={20} spacing={10} />
        </View>
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonList rows={4} />
        </View>
      </View>
    );
  }

  return (
    <View style={habitStyles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* 日期标题 */}
        <View style={habitStyles.dateRow}>
          <Text style={habitStyles.dateText}>{headerDate}</Text>
        </View>

        {/* 顶部统计概览 3 卡片（本月坚持 / 连续打卡 / 本周完成率） */}
        <View style={habitStyles.statsRow}>
          <View style={habitStyles.statCard}>
            <Text style={habitStyles.statEmoji}>📅</Text>
            <Text style={habitStyles.statNumber}>
              {monthData?.completedDays ?? 0}
            </Text>
            <Text style={habitStyles.statUnit}>天</Text>
            <Text style={habitStyles.statLabel}>本月坚持</Text>
          </View>
          <View style={habitStyles.statCard}>
            <Text style={habitStyles.statEmoji}>🔥</Text>
            <Text style={habitStyles.statNumber}>{streakDays}</Text>
            <Text style={habitStyles.statUnit}>天</Text>
            <Text style={habitStyles.statLabel}>连续打卡</Text>
          </View>
          <View style={habitStyles.statCard}>
            {/* 本周完成率：进度环 + 变化徽章（任务规范 #1） */}
            <View style={habitStyles.statRingRow}>
              <ProgressRing percent={Math.round(thisWeek ?? 0)} size={54} />
              <ChangeBadge change={change} verdict={verdict} />
            </View>
            <Text style={habitStyles.statLabel}>本周完成率</Text>
          </View>
        </View>

        {/* 激励文案（任务规范 #4）：温和鼓励家长和孩子 */}
        {lastWeek > 0 && <EncouragementLine change={change} verdict={verdict} />}

        {/* 今日情绪（融入习惯列表下方） */}
        <PressableScale
          style={[
            habitStyles.emotionBanner,
            todayEmotionMeta
              ? habitStyles.emotionBannerFilled
              : habitStyles.emotionBannerEmpty,
          ]}
          onPress={() => setEmotionModalOpen(true)}
          haptic={todayEmotionMeta ? 'none' : 'light'}
        >
          <Text style={habitStyles.emotionEmoji}>
            {todayEmotionMeta?.emoji ?? '💭'}
          </Text>
          <View style={habitStyles.emotionBannerInfo}>
            <Text style={habitStyles.emotionBannerTitle}>
              {todayEmotionMeta
                ? `今天心情：${todayEmotionMeta.label}`
                : '💭 今天心情怎么样？'}
            </Text>
            <Text style={habitStyles.emotionBannerSub}>
              {todayEmotionMeta
                ? '点击查看详情或修改'
                : '点击记录小明今天的小情绪'}
            </Text>
          </View>
          <View style={habitStyles.emotionRecordBtn}>
            <Text style={habitStyles.emotionRecordBtnText}>
              {todayEmotionMeta ? '查看' : '记录'}
            </Text>
          </View>
        </PressableScale>

        {/* 进度卡片（今日完成度） */}
        {total > 0 ? (
          <View style={habitStyles.progressCard}>
            <View style={habitStyles.progressTop}>
              <View style={habitStyles.progressTextRow}>
                <Text style={habitStyles.progressNumber}>{completed}</Text>
                <Text style={habitStyles.progressTotal}> / {total}</Text>
              </View>
              <Text style={habitStyles.progressPercent}>{percent}%</Text>
            </View>
            <View style={habitStyles.progressBarOuter}>
              <View
                style={[
                  habitStyles.progressBarInner,
                  { width: `${percent}%` },
                ]}
              />
            </View>
            <Text style={habitStyles.progressHint}>
              {completed >= total && total > 0
                ? HABIT.AllDoneToday
                : HABIT.KeepGoing(total - completed)}
            </Text>
          </View>
        ) : (
          // 没有任务数据
          <ScenarioEmpty
            icon="📋"
            title={HABIT.NoTasksTitle}
            description={HABIT.NoTasksDesc}
            actionText={HABIT.NoTasksAction}
            onAction={() => router.push('/habit/task/create' as any)}
          />
        )}

        {/* 任务列表 */}
        {sortedTasks.length > 0 &&
          sortedTasks.map((t) => (
            <TaskItem
              key={t.id}
              taskName={t.taskName}
              taskDesc={t.taskDesc}
              icon={t.icon}
              encouragement={t.encouragement}
              rewardPoints={t.rewardPoints}
              isCompleted={t.checkInStatus === 'completed'}
              completedAt={t.completedAt}
              checking={submittingId === t.id}
              onCheckin={() =>
                handleCheckin(t.id, t.taskName, t.encouragement, t.rewardPoints)
              }
            />
          ))}

        {/* ===== 积分展示区（从原 Points Tab 移入） ===== */}
        <View style={habitStyles.pointsCard}>
          {/* 顶部：💰 总积分 */}
          <View style={habitStyles.pointsHeader}>
            <Text style={habitStyles.pointsTitle}>💰 总积分 </Text>
            <AnimatedNumberDisplay value={totalPoints} />
            <Text style={habitStyles.pointsTitle}> 分</Text>
          </View>
          {/* 三标签：可用 / 已使用 / 可兑换 */}
          <View style={habitStyles.pointsTagsRow}>
            <View style={[habitStyles.pointsTag, habitStyles.pointsTagAvailable]}>
              <Text style={habitStyles.pointsTagLabel}>可用</Text>
              <Text style={habitStyles.pointsTagValue}>
                <AnimatedNumberDisplay value={availablePoints} /> 分
              </Text>
            </View>
            <View style={[habitStyles.pointsTag, habitStyles.pointsTagUsed]}>
              <Text style={habitStyles.pointsTagLabel}>已使用</Text>
              <Text style={habitStyles.pointsTagValue}>
                <AnimatedNumberDisplay value={usedPoints} /> 分
              </Text>
            </View>
            <View style={[habitStyles.pointsTag, habitStyles.pointsTagRedeem]}>
              <Text style={habitStyles.pointsTagLabel}>可兑换</Text>
              <Text style={habitStyles.pointsTagValue}>
                <AnimatedNumberDisplay value={availablePoints} /> 分
              </Text>
            </View>
          </View>
          {/* 近 7 天趋势 */}
          <View style={habitStyles.pointsChartWrap}>
            <Text style={habitStyles.pointsSectionLabel}>近 7 天积分趋势</Text>
            {trendLoading && trend.length === 0 ? (
              <View style={{ height: 140 }}>
                <SkeletonList rows={1} rowHeight={120} />
              </View>
            ) : (
              <TrendChart data={trend} height={140} />
            )}
          </View>
          {/* 积分按钮区：商城入口 + 规则说明 */}
          <View style={habitStyles.pointsActionRow}>
            <TouchableOpacity
              style={[habitStyles.pointsActionBtn, habitStyles.pointsActionBtnPrimary]}
              onPress={() => router.push('/points/redeem' as any)}
              activeOpacity={0.8}
            >
              <Text style={habitStyles.pointsActionBtnPrimaryText}>
                🎁 去积分商城
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[habitStyles.pointsActionBtn, habitStyles.pointsActionBtnGhost]}
              onPress={() => setRulesVisible(true)}
              activeOpacity={0.7}
            >
              <Text style={habitStyles.pointsActionBtnGhostText}>
                📖 积分规则
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* ===== 右下角浮动按钮：日历快捷入口 ===== */}
      <TouchableOpacity
        style={habitStyles.fab}
        onPress={() => {
          const today = formatHeaderDate();
          const d = new Date();
          const pad = (n: number) => `${n}`.padStart(2, '0');
          const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
          router.push(`/habit/day/${dateStr}` as any);
          void today;
        }}
        activeOpacity={0.85}
        accessibilityLabel="打开习惯日历"
      >
        <Text style={habitStyles.fabEmoji}>📅</Text>
      </TouchableOpacity>

      {/* 打卡完成激励动画 */}
      <CheckinCelebration {...celebrationProps} visible={isVisible} />

      {/* 情绪记录弹窗 */}
      <EmotionRecordModal
        visible={emotionModalOpen}
        onClose={() => setEmotionModalOpen(false)}
        onSubmit={async (payload) => {
          try {
            await submitEmotion(payload);
            toast.success('已记录今天的心情');
            void refreshEmotion();
          } catch {
            toast.error('记录失败，请稍后再试');
          }
        }}
      />

      {/* 积分规则说明 Modal */}
      <Modal
        visible={rulesVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRulesVisible(false)}
      >
        <Pressable
          style={habitStyles.rulesModalMask}
          onPress={() => setRulesVisible(false)}
        >
          <Pressable
            style={habitStyles.rulesModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={habitStyles.rulesModalHeader}>
              <Text style={habitStyles.rulesModalEmoji}>📖</Text>
              <Text style={habitStyles.rulesModalTitle}>积分获取规则</Text>
              <TouchableOpacity onPress={() => setRulesVisible(false)}>
                <Text style={habitStyles.rulesModalClose}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={habitStyles.rulesModalItem}>
              <Text style={habitStyles.rulesModalItemEmoji}>📌</Text>
              <View style={habitStyles.rulesModalItemBody}>
                <Text style={habitStyles.rulesModalItemTitle}>完成任务打卡</Text>
                <Text style={habitStyles.rulesModalItemDesc}>
                  每完成一个习惯打卡获得 +10 积分
                </Text>
              </View>
            </View>

            <View style={habitStyles.rulesModalItem}>
              <Text style={habitStyles.rulesModalItemEmoji}>🔥</Text>
              <View style={habitStyles.rulesModalItemBody}>
                <Text style={habitStyles.rulesModalItemTitle}>连续打卡奖励</Text>
                <Text style={habitStyles.rulesModalItemDesc}>
                  连续 7 天额外 +20 分，连续 30 天额外 +100 分
                </Text>
              </View>
            </View>

            <View style={habitStyles.rulesModalItem}>
              <Text style={habitStyles.rulesModalItemEmoji}>🏅</Text>
              <View style={habitStyles.rulesModalItemBody}>
                <Text style={habitStyles.rulesModalItemTitle}>解锁勋章</Text>
                <Text style={habitStyles.rulesModalItemDesc}>
                  解锁新勋章每次额外获得 +30 积分
                </Text>
              </View>
            </View>

            <View style={habitStyles.rulesModalItem}>
              <Text style={habitStyles.rulesModalItemEmoji}>🎁</Text>
              <View style={habitStyles.rulesModalItemBody}>
                <Text style={habitStyles.rulesModalItemTitle}>兑换奖励</Text>
                <Text style={habitStyles.rulesModalItemDesc}>
                  在积分商城用积分兑换实物奖励
                </Text>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
