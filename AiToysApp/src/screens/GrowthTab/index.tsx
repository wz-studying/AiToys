/**
 * 成长 Tab 页面
 *
 * 页面结构（自上而下）：
 *   1. 问候区          时间段问候 + 成长天数（点击进入编辑孩子信息）
 *   2. 设备状态卡片    机器人 + 状态文案 + 电量进度环
 *   3. 今日进度环      完成数 / 总数 + 动态进度文案
 *   4. 童言无忌        今日最新对话气泡（蓝=孩子 / 橙=小智）
 *   5. 今日情绪        有记录展示 Emoji+名称；无记录引导去记录
 *   6. 待办习惯列表    默认折叠第一条 + "展开 X 项"
 *   7. 快捷操作栏      🎤 和孩子说话 / 📖 今日故事
 *
 * 数据源（Store 字段优先；不写死任何数据）：
 *   - useUserStore：childName / childBirthday / getGrowthDays
 *   - useDeviceStore：getStatusText / getBatteryLevel / getBatteryColor
 *   - useHabitStore：getTodayProgress / todayTasks / tasks
 *   - useChildStore：currentChild（驱动情绪接口）
 *   - useEmotion：今日情绪记录
 *   - components/DialogueCard：童言无忌气泡（mock fallback，可传 API 数据）
 */

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/theme';
import { Card, ProgressRing, EmptyState, StatusBadge } from '@/components/common';
import { toast } from '@/store/useToastStore';
import { useUserStore } from '@/store/useUserStore';
import { useDeviceStore } from '@/store/useDeviceStore';
import { useHabitStore } from '@/store/useHabitStore';
import { useChildStore } from '@/store/useChildStore';
import { useEmotion } from '@/pages/Habit/hooks/useEmotion';
import { EMOTION_META } from '@/pages/Habit/components/emotionMeta';
import { DialogueCard } from './components/DialogueCard';
import { haptic } from '@/utils/haptic';
import type { EmotionType } from '@/api/habitApi';
import type { TodayTaskItem } from '@/api/habit';

// ---------- 小智点评预设池（任务规范：完成时固定，不刷新变化） ----------
const HABIT_COMMENTS: string[] = [
  '今天比昨天早了5分钟，太厉害了！',
  '起床速度像小火箭！',
  '自己穿衣服，真是大哥哥了！',
  '早上精神这么好，今天一定很棒！',
  '第一个完成的任务，给小明点赞！',
  '每天都进步一点点，真了不起！',
];

// 单次 App 运行内，把"taskId → 点评"缓存住，避免刷新页面后随机变
function pickStickyComment(taskId: number, cache: Map<number, string>): string {
  const hit = cache.get(taskId);
  if (hit) return hit;
  const picked = HABIT_COMMENTS[Math.floor(Math.random() * HABIT_COMMENTS.length)];
  cache.set(taskId, picked);
  return picked;
}

// ---------- 时段问候 ----------
function getGreetingByHour(hour: number): { emoji: string; text: string } {
  if (hour >= 6 && hour < 12) return { emoji: '☀️', text: '早安，新的一天开始啦！' };
  if (hour >= 12 && hour < 18) return { emoji: '🌤️', text: '下午好，今天过得开心吗？' };
  if (hour >= 18 && hour < 24) return { emoji: '🌙', text: '晚上好，准备听睡前故事了吗？' };
  return { emoji: '🌙', text: '夜深了，该睡觉啦！' };
}

// ---------- 习惯图标映射（后端 TaskListItem 不带 icon，约定关键词→emoji） ----------
const HABIT_ICON_MAP: Record<string, string> = {
  起床: '🛏️', 睡觉: '🌙', 刷牙: '🪥', 洗脸: '🧼', 洗澡: '🛁',
  阅读: '📚', 看书: '📖', 故事: '📖', 学习: '✏️', 写字: '✍️',
  运动: '🏃', 跑步: '🏃', 跳绳: '🤸', 篮球: '🏀', 足球: '⚽',
  吃饭: '🍚', 蔬菜: '🥦', 水果: '🍎', 喝水: '💧', 牛奶: '🥛',
  整理: '🧸', 玩具: '🧸', 收纳: '📦', 打扫: '🧹',
  画画: '🎨', 音乐: '🎵', 钢琴: '🎹', 唱歌: '🎤',
  散步: '🚶', 户外: '🌳',
};
function pickHabitIcon(name: string): string {
  for (const key of Object.keys(HABIT_ICON_MAP)) {
    if (name?.includes(key)) return HABIT_ICON_MAP[key];
  }
  return '✨';
}
function formatRemindTime(t?: string | null): string {
  if (!t) return '--:--';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

// ---------- 单个待办习惯项 ----------
type PendingHabitProps = {
  time: string;
  name: string;
  icon: string;
  onRemind: (name: string) => void;
};

function PendingHabitItem({ time, name, icon, onRemind }: PendingHabitProps) {
  const [reminded, setReminded] = useState(false);

  const handlePress = () => {
    if (reminded) return;
    haptic.light();
    onRemind(name);
    toast.success(`已提醒：${name}`, '小智会稍后再提醒一次');
    setReminded(true);
    setTimeout(() => setReminded(false), 3000);
  };

  return (
    <View style={styles.pendingRow}>
      <View style={styles.pendingLeft}>
        <Text style={styles.pendingTime}>{time}</Text>
        <Text style={styles.pendingIcon}>{icon}</Text>
        <Text style={styles.pendingName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      <View style={styles.pendingRight}>
        <StatusBadge type="warning" text="等小明哦" style={styles.badgeLeft} />
        <TouchableOpacity
          style={[styles.remindBtn, reminded && styles.remindBtnDone]}
          activeOpacity={0.7}
          onPress={handlePress}
          disabled={reminded}
        >
          <Text style={[styles.remindBtnText, reminded && styles.remindBtnTextDone]}>
            {reminded ? '⏰ 已提醒' : '💬 提醒我'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------- 单个已完成习惯项 ----------
type CompletedHabitProps = {
  time: string;
  name: string;
  icon: string;
  comment: string;
};

function CompletedHabitItem({ time, name, icon, comment }: CompletedHabitProps) {
  return (
    <View style={styles.completedRow}>
      <View style={styles.completedHeader}>
        <Text style={styles.pendingTime}>{time}</Text>
        <Text style={styles.pendingIcon}>{icon}</Text>
        <Text style={styles.pendingName} numberOfLines={1}>
          {name}
        </Text>
        <StatusBadge type="success" text="太棒了" />
      </View>
      <View style={styles.commentBox}>
        <Text style={styles.commentText}>小智说：{comment}</Text>
      </View>
    </View>
  );
}

// ===================== 主页面 =====================
export default function GrowthTab() {
  const insets = useSafeAreaInsets();

  // ---- Store 原始 state（订阅用，触发组件响应式更新） ----
  const getGrowthDays = useUserStore(s => s.getGrowthDays);
  const childBirthday = useUserStore(s => s.childBirthday);
  const userChildName = useUserStore(s => s.childName);

  // 孩子信息：权威源 = useChildStore.currentChild，缺失时回退 useUserStore
  const currentChild = useChildStore(s => s.currentChild);
  const fetchChildren = useChildStore(s => s.fetchChildren);
  const childName = currentChild?.name || currentChild?.childName || userChildName;

  // 设备：订阅 devices / currentDevice 触发响应式更新
  const devices = useDeviceStore(s => s.devices);
  const currentDevice = useDeviceStore(s => s.currentDevice);
  const fetchDevices = useDeviceStore(s => s.fetchDevices);

  // 习惯：订阅原始 state，派生方法 useMemo 化保证响应式
  const fetchTasks = useHabitStore(s => s.fetchTasks);
  const todayTasks = useHabitStore(s => s.todayTasks);
  const tasks = useHabitStore(s => s.tasks);

  // 今日情绪
  const { today: todayEmotion } = useEmotion(currentChild?.id);

  // ---- 数据拉取（首次进入 + childId 变化时） ----
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  useEffect(() => {
    fetchTasks().catch(() => {
      /* swallow: 离线场景下走本地缓存 */
    });
  }, [fetchTasks]);

  useEffect(() => {
    if (currentChild?.id) {
      fetchTasks(currentChild.id).catch(() => {});
    }
  }, [currentChild?.id, fetchTasks]);

  // ---- 派生：问候 ----
  const [hour] = useState(() => new Date().getHours());
  const greeting = useMemo(() => getGreetingByHour(hour), [hour]);

  // ---- 派生：成长天数 ----
  const growthDays = useMemo(() => {
    if (!childBirthday) return null;
    return getGrowthDays();
  }, [childBirthday, getGrowthDays]);

  // ---- 设备派生（useMemo 订阅 devices/currentDevice，方法读最新 state） ----
  const devicePrimary = useMemo(
    () => useDeviceStore.getState().getPrimaryDevice(),
    [devices, currentDevice],
  );
  const deviceName = devicePrimary?.deviceName || '小智机器人';
  const batteryLevel = useMemo(
    () => useDeviceStore.getState().getBatteryLevel(),
    [devices, currentDevice],
  );
  const batteryColor = useMemo(
    () => useDeviceStore.getState().getBatteryColor(),
    [batteryLevel],
  );
  const deviceStatusText = useMemo(
    () => useDeviceStore.getState().getStatusText(),
    [devices, currentDevice, batteryLevel],
  );

  // ---- 今日进度（订阅 todayTasks 后 useMemo 派生） ----
  const todayProgress = useMemo(
    () => useHabitStore.getState().getTodayProgress(),
    [todayTasks],
  );
  const todayCompleted = todayProgress.completed;
  const todayTotal = todayProgress.total;
  const progress = todayTotal === 0 ? 0 : todayCompleted / todayTotal;

  const progressMessage = useMemo(() => {
    if (todayTotal === 0) {
      return { emoji: '🌱', text: '还没有习惯计划' };
    }
    if (todayCompleted === todayTotal) {
      return { emoji: '🎉', text: '太棒了！今天所有小事都完成啦！' };
    }
    if (todayCompleted === 0) {
      return { emoji: '🌱', text: '今天还没有开始，和小智一起行动起来吧！' };
    }
    const remaining = todayTotal - todayCompleted;
    return {
      emoji: '✊',
      text: `今天已经完成 ${todayCompleted} 件小事，还有 ${remaining} 件在等${childName}哦`,
    };
  }, [todayCompleted, todayTotal, childName]);

  // ---- 待办习惯 + 已完成习惯（任务规范：混合按时间从早到晚排序） ----
  // 点评缓存：taskId→comment（运行期稳定，刷新不重洗）
  const commentCacheRef = useRef<Map<number, string>>(new Map());

  const pendingHabits = useMemo(() => {
    const list = todayTasks
      .filter((t: TodayTaskItem) => t.checkInStatus !== 'completed')
      .slice()
      .sort((a, b) => formatRemindTime(a.remindTime).localeCompare(formatRemindTime(b.remindTime)));
    return list.map(t => ({
      id: t.id,
      name: t.taskName,
      time: formatRemindTime(t.remindTime),
      icon: pickHabitIcon(t.taskName),
    }));
  }, [todayTasks]);

  const completedHabits = useMemo(() => {
    const list = todayTasks
      .filter((t: TodayTaskItem) => t.checkInStatus === 'completed')
      .slice()
      .sort((a, b) => formatRemindTime(a.remindTime).localeCompare(formatRemindTime(b.remindTime)));
    return list.map(t => ({
      id: t.id,
      name: t.taskName,
      time: formatRemindTime(t.remindTime),
      icon: pickHabitIcon(t.taskName),
      comment: pickStickyComment(t.id, commentCacheRef.current),
    }));
  }, [todayTasks]);

  // 总习惯数（如包含已暂停/过期）—— 用于"无任何习惯"空态判断
  const hasAnyHabit = tasks.length > 0;
  const allHabitsDone = todayTotal > 0 && todayCompleted === todayTotal;

  // ---- 交互 ----
  const handleGrowthPress = useCallback(() => {
    console.log('跳转编辑孩子信息');
  }, []);

  const handleDevicePress = useCallback(() => {
    console.log('跳转设备详情页');
  }, []);

  const handleProgressPress = useCallback(() => {
    console.log('跳转至习惯 Tab');
  }, []);

  const handleRemind = useCallback((name: string) => {
    console.log('提醒：', name);
  }, []);

  const handleAddHabit = useCallback(() => {
    console.log('跳转至习惯 Tab（新建）');
  }, []);

  const handleStartConversation = useCallback(() => {
    haptic.medium();
    console.log('跳转至对话页面：和孩子说话');
  }, []);

  const handleOpenStory = useCallback(() => {
    haptic.light();
    console.log('跳转至故事页面：今日故事');
  }, []);

  const handleEmotionPress = useCallback(() => {
    console.log('跳转至习惯 Tab - 情绪记录区域');
  }, []);

  // 渲染时间线主体：已完成 + 待完成 先按时间合并排序
  const renderTodoBody = () => {
    if (!hasAnyHabit) {
      return (
        <EmptyState
          icon="🧸"
          title="还没有习惯计划"
          description="小智还不知道孩子喜欢什么，快来给他定个第一个小目标吧！"
          actionText="🎯 去设定习惯"
          onAction={handleAddHabit}
        />
      );
    }

    if (allHabitsDone) {
      return (
        <View style={styles.goldDoneCard}>
          <Text style={styles.goldDoneText}>🎉 今天的小惊喜全部完成啦！</Text>
        </View>
      );
    }

    // 合并：已完成 + 待完成，按时间从早到晚
    const merged = [
      ...completedHabits.map(h => ({ kind: 'done' as const, ...h })),
      ...pendingHabits.map(h => ({ kind: 'todo' as const, ...h })),
    ].sort((a, b) => a.time.localeCompare(b.time));

    return (
      <View>
        {merged.map(item =>
          item.kind === 'done' ? (
            <CompletedHabitItem
              key={`done-${item.id}`}
              time={item.time}
              name={item.name}
              icon={item.icon}
              comment={item.comment}
            />
          ) : (
            <PendingHabitItem
              key={`todo-${item.id}`}
              time={item.time}
              name={item.name}
              icon={item.icon}
              onRemind={handleRemind}
            />
          ),
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. 问候区 */}
        <View style={styles.section}>
          <Text style={styles.greetingText}>
            {greeting.emoji} @{childName} {greeting.text}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.section}
          onPress={handleGrowthPress}
          activeOpacity={0.7}
        >
          {growthDays !== null ? (
            <Text style={styles.growthText}>
              📅 {childName}的第 {growthDays} 天
            </Text>
          ) : (
            <Text style={styles.growthText}>🎈 快来记录孩子的成长吧</Text>
          )}
        </TouchableOpacity>

        {/* 2. 设备状态卡片 */}
        <TouchableOpacity activeOpacity={0.85} onPress={handleDevicePress}>
          <Card style={styles.deviceCard}>
            <View style={styles.deviceContent}>
              <View style={styles.deviceLeft}>
                <Text style={styles.robotEmoji}>🤖</Text>
                <View style={styles.deviceInfo}>
                  <Text style={styles.deviceName}>{deviceName}</Text>
                  <Text style={styles.deviceStatus}>{deviceStatusText}</Text>
                </View>
              </View>
              <ProgressRing
                progress={batteryLevel / 100}
                size={56}
                strokeWidth={5}
                color={batteryColor}
              >
                <Text style={styles.batteryText}>{batteryLevel}%</Text>
              </ProgressRing>
            </View>
          </Card>
        </TouchableOpacity>

        {/* 3. 今日进度环 */}
        <TouchableOpacity activeOpacity={0.85} onPress={handleProgressPress}>
          <Card style={styles.progressCard}>
            <View style={styles.progressContent}>
              <ProgressRing progress={progress} size={72} strokeWidth={6}>
                <Text style={styles.progressRingText}>
                  {todayCompleted}/{todayTotal}
                </Text>
              </ProgressRing>
              <View style={styles.progressInfo}>
                <Text style={styles.progressTitle}>今日完成进度</Text>
                <Text style={styles.progressMessage}>
                  {progressMessage.emoji} {progressMessage.text}
                </Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* 4. 童言无忌 */}
        <DialogueCard />

        {/* 5. 今日情绪 */}
        <Card style={styles.emotionCard}>
          {todayEmotion ? (
            <View style={styles.emotionRow}>
              <Text style={styles.emotionEmoji}>
                {EMOTION_META[todayEmotion.emotionType as EmotionType]?.emoji ?? '🙂'}
              </Text>
              <View style={styles.emotionInfo}>
                <Text style={styles.emotionTitle}>今日情绪</Text>
                <Text style={styles.emotionName}>
                  {EMOTION_META[todayEmotion.emotionType as EmotionType]?.label ??
                    todayEmotion.emotionType}
                </Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.emotionRow}
              activeOpacity={0.7}
              onPress={handleEmotionPress}
            >
              <Text style={styles.emotionEmoji}>💭</Text>
              <View style={styles.emotionInfo}>
                <Text style={styles.emotionTitle}>今日情绪</Text>
                <Text style={styles.emotionPlaceholder}>记录今日心情</Text>
              </View>
              <Text style={styles.emotionArrow}>›</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* 6. 待办习惯列表（折叠） */}
        <View style={styles.todoSection}>
          <View style={styles.todoHeader}>
            <Text style={styles.todoTitle}>📖 {childName} 今日小事记</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => console.log('查看全部习惯')}>
              <Text style={styles.viewAllText}>查看全部 →</Text>
            </TouchableOpacity>
          </View>
          <Card style={styles.todoCard}>{renderTodoBody()}</Card>
        </View>

        <View style={{ height: theme.spacing.xxl }} />
      </ScrollView>

      {/* 7. 快捷操作栏 */}
      <View
        style={[
          styles.quickBar,
          { paddingBottom: insets.bottom + theme.spacing.md },
        ]}
      >
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleStartConversation}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>🎤 和孩子说话</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={handleOpenStory}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryBtnText}>📖 今日故事</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  section: { marginBottom: theme.spacing.lg },

  greetingText: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.primary,
    lineHeight: 32,
  },
  growthText: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.secondary,
    lineHeight: 22,
  },

  deviceCard: { marginBottom: theme.spacing.lg },
  deviceContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deviceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  robotEmoji: { fontSize: 44, marginRight: theme.spacing.md },
  deviceInfo: { flex: 1 },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  deviceStatus: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  batteryText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },

  progressCard: { marginBottom: theme.spacing.lg },
  progressContent: { flexDirection: 'row', alignItems: 'center' },
  progressRingText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  progressInfo: { flex: 1, marginLeft: theme.spacing.lg },
  progressTitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  progressMessage: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },

  emotionCard: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.lg },
  emotionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emotionEmoji: { fontSize: 36, marginRight: theme.spacing.md },
  emotionInfo: { flex: 1 },
  emotionTitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  emotionName: { fontSize: 16, fontWeight: '600', color: theme.colors.text },
  emotionPlaceholder: {
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  emotionArrow: {
    fontSize: 24,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },

  todoSection: { marginTop: theme.spacing.md },
  todoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  todoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  viewAllText: { fontSize: 14, color: theme.colors.primary },
  todoCard: { paddingVertical: theme.spacing.sm },

  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  pendingLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  pendingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  badgeLeft: { marginRight: 4 },
  pendingTime: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginRight: theme.spacing.md,
    minWidth: 44,
  },
  pendingIcon: { fontSize: 20, marginRight: theme.spacing.sm },
  pendingName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.text,
  },
  remindBtn: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.cardBg,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  remindBtnDone: {
    backgroundColor: theme.colors.successBg,
    borderColor: theme.colors.success,
  },
  remindBtnText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  remindBtnTextDone: { color: theme.colors.success },

  // 已完成习惯
  completedRow: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.successBg,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentBox: {
    marginTop: 6,
    marginLeft: 44 + 20 + theme.spacing.sm + theme.spacing.md, // 对齐 name
    paddingTop: 4,
  },
  commentText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    fontStyle: 'italic',
  },

  goldDoneCard: {
    backgroundColor: theme.colors.warningBg,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  goldDoneText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.warning,
  },

  quickBar: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  primaryBtn: {
    flex: 3,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryBtn: {
    flex: 2,
    backgroundColor: theme.colors.cardBg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  secondaryBtnText: {
    color: theme.colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
