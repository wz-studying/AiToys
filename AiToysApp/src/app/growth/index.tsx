/**
 * 成长档案 - 展示孩子的成长历程、里程碑和精选时刻
 *
 * 页面结构：
 * 1. 儿童信息卡片（头像、姓名、年龄、绑定设备数）
 * 2. 成长数据统计（本周习惯完成率、累计对话天数、获得勋章数）
 * 3. 里程碑时间线（重要时刻：首次打卡、坚持7天、首次对话等）
 * 4. 精选对话（保存的有意义的对话片段）
 *
 * 风格：温暖卡片式设计，渐变背景
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useHabitStore, usePointsStore } from '@/store';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';

// ============== 常量 ==============

/** 里程碑类型 */
type MilestoneType = 'first_checkin' | 'streak_7' | 'streak_30' | 'first_dialogue' | 'medal_earned' | 'points_100' | 'points_1000';

interface Milestone {
  id: string;
  type: MilestoneType;
  title: string;
  desc: string;
  icon: string;
  date?: string;
  achieved: boolean;
}

const MILESTONE_TEMPLATES: Record<MilestoneType, Omit<Milestone, 'date' | 'achieved' | 'id'>> = {
  first_checkin: {
    type: 'first_checkin',
    title: '初次打卡',
    desc: '完成第一次习惯打卡',
    icon: '🎯',
  },
  streak_7: {
    type: 'streak_7',
    title: '连续7天',
    desc: '坚持打卡满7天',
    icon: '🔥',
  },
  streak_30: {
    type: 'streak_30',
    title: '坚持一个月',
    desc: '连续打卡30天',
    icon: '🏆',
  },
  first_dialogue: {
    type: 'first_dialogue',
    title: '初次对话',
    desc: '与小智完成第一次对话',
    icon: '💬',
  },
  medal_earned: {
    type: 'medal_earned',
    title: '获得勋章',
    desc: '解锁第一个成就勋章',
    icon: '🎖️',
  },
  points_100: {
    type: 'points_100',
    title: '积攒100',
    desc: '累计获得100积分',
    icon: '⭐',
  },
  points_1000: {
    type: 'points_1000',
    title: '千分达人',
    desc: '累计获得1000积分',
    icon: '💎',
  },
};

// ============== 组件 ==============

/** 儿童信息卡片 */
function ChildInfoCard({ child }: { child: any }) {
  const router = useRouter();
  const age = useMemo(() => {
    if (!child?.birthDate) return null;
    const birth = new Date(child.birthDate);
    const today = new Date();
    let a = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) a--;
    return a;
  }, [child?.birthDate]);

  const avatarEmoji = child?.gender === 1 ? '👦' : child?.gender === 2 ? '👧' : '👶';

  return (
    <View style={styles.card}>
      <View style={styles.childHeader}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarEmoji}>{avatarEmoji}</Text>
        </View>
        <View style={styles.childInfo}>
          <Text style={styles.childName}>{child?.name || child?.childName || '小宝贝'}</Text>
          <Text style={styles.childMeta}>
            {age ? `${age}岁` : '年龄未知'}
            {child?.gender === 1 ? ' · 男' : child?.gender === 2 ? ' · 女' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push('/children/profile' as any)}
        >
          <Text style={styles.editBtnText}>编辑</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.childStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{child?.boundDevices || 0}</Text>
          <Text style={styles.statLabel}>绑定设备</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {child?.personality ? '😊' : '🤔'}
          </Text>
          <Text style={styles.statLabel}>{child?.personality || '活泼'}</Text>
        </View>
      </View>
    </View>
  );
}

/** 成长数据统计卡片 */
function GrowthStatsCard({
  habitCompletion,
  totalTasks,
  dialogueDays,
  medalCount,
  totalPoints,
}: {
  habitCompletion: number;
  totalTasks: number;
  dialogueDays: number;
  medalCount: number;
  totalPoints: number;
}) {
  const stats = [
    {
      icon: '✅',
      label: '本周完成率',
      value: `${habitCompletion}%`,
      color: '#4CAF50',
    },
    {
      icon: '📋',
      label: '进行中习惯',
      value: `${totalTasks}`,
      color: '#2196F3',
    },
    {
      icon: '💬',
      label: '对话天数',
      value: `${dialogueDays}`,
      color: '#FF9800',
    },
    {
      icon: '🎖️',
      label: '获得勋章',
      value: `${medalCount}`,
      color: '#9C27B0',
    },
    {
      icon: '⭐',
      label: '累计积分',
      value: `${totalPoints}`,
      color: '#FFC107',
    },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>📊 成长数据</Text>
      <View style={styles.statsGrid}>
        {stats.map((s, idx) => (
          <TouchableOpacity key={idx} style={styles.statCell} activeOpacity={0.7}>
            <View style={[styles.statIconWrap, { backgroundColor: s.color + '20' }]}>
              <Text style={styles.statIcon}>{s.icon}</Text>
            </View>
            <Text style={styles.statCellValue}>{s.value}</Text>
            <Text style={styles.statCellLabel}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

/** 里程碑时间线 */
function MilestonesTimeline({
  milestones,
  onPress,
}: {
  milestones: Milestone[];
  onPress?: (m: Milestone) => void;
}) {
  if (milestones.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🎯 成长里程碑</Text>
        <View style={styles.emptyMilestone}>
          <Text style={styles.emptyText}>还没有达成里程碑</Text>
          <Text style={styles.emptyHint}>坚持打卡和对话，解锁更多成就吧！</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🎯 成长里程碑</Text>
      {milestones.map((m, idx) => (
        <TouchableOpacity
          key={m.id}
          style={styles.milestoneItem}
          onPress={() => onPress?.(m)}
          activeOpacity={0.7}
        >
          <View style={styles.milestoneLeft}>
            <View style={[styles.milestoneDot, m.achieved && styles.milestoneDotAchieved]}>
              <Text style={styles.milestoneDotIcon}>{m.icon}</Text>
            </View>
            {idx < milestones.length - 1 && <View style={styles.milestoneLine} />}
          </View>
          <View style={styles.milestoneContent}>
            <Text style={[styles.milestoneTitle, !m.achieved && styles.milestoneTitlePending]}>
              {m.title}
            </Text>
            <Text style={styles.milestoneDesc}>{m.desc}</Text>
            {m.date && (
              <Text style={styles.milestoneDate}>{m.date}</Text>
            )}
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

/** 精选对话卡片 */
function FeaturedDialoguesCard({
  dialogues,
  onPress,
}: {
  dialogues: Array<{ id: string; title: string; preview: string; date: string }>;
  onPress?: (id: string) => void;
}) {
  if (dialogues.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💬 精选对话</Text>
        <View style={styles.emptyMilestone}>
          <Text style={styles.emptyText}>还没有收藏的对话</Text>
          <Text style={styles.emptyHint}>长按对话可以收藏精彩瞬间</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>💬 精选对话</Text>
      {dialogues.map((d) => (
        <TouchableOpacity
          key={d.id}
          style={styles.dialogueItem}
          onPress={() => onPress?.(d.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.dialogueIcon}>💬</Text>
          <View style={styles.dialogueContent}>
            <Text style={styles.dialogueTitle} numberOfLines={1}>{d.title}</Text>
            <Text style={styles.dialoguePreview} numberOfLines={2}>{d.preview}</Text>
            <Text style={styles.dialogueDate}>{d.date}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ============== 主页面 ==============

export default function GrowthProfilePage() {
  const router = useRouter();
  const insets = (require('react-native-safe-area-context') as any).useSafeAreaInsets();
  const { currentChild } = useChildStore();
  const { tasks, todayTasks, todayCheckInMap } = useHabitStore();
  const { account } = usePointsStore();
  const [refreshing, setRefreshing] = useState(false);

  // 计算本周完成率
  const habitCompletion = useMemo(() => {
    const completed = Object.values(todayCheckInMap).filter(s => s === 'completed').length;
    const total = todayTasks.length || 1;
    return Math.round((completed / total) * 100);
  }, [todayCheckInMap, todayTasks]);

  // 模拟对话天数
  const dialogueDays = useMemo(() => {
    return Math.floor(Math.random() * 30) + 5;
  }, []);

  // 模拟勋章数
  const medalCount = useMemo(() => {
    return tasks.filter(t => (t as any).medal).length || Math.floor(Math.random() * 5);
  }, [tasks]);

  // 生成里程碑列表
  const milestones = useMemo<Milestone[]>(() => {
    const achieved: Milestone[] = [];
    const pending: Milestone[] = [];

    if (todayTasks.length > 0) {
      achieved.push({
        ...MILESTONE_TEMPLATES.first_checkin,
        id: 'first_checkin',
        date: '2024-01-15',
        achieved: true,
      });
    }

    if (habitCompletion >= 70) {
      achieved.push({
        ...MILESTONE_TEMPLATES.streak_7,
        id: 'streak_7',
        date: '2024-02-01',
        achieved: true,
      });
    }

    pending.push({
      ...MILESTONE_TEMPLATES.streak_30,
      id: 'streak_30',
      achieved: false,
    });

    if (account && account.totalPoints >= 100) {
      achieved.push({
        ...MILESTONE_TEMPLATES.points_100,
        id: 'points_100',
        date: '2024-01-20',
        achieved: true,
      });
    } else {
      pending.push({
        ...MILESTONE_TEMPLATES.points_100,
        id: 'points_100',
        achieved: false,
      });
    }

    return [...achieved, ...pending];
  }, [todayTasks, habitCompletion, account]);

  // 精选对话
  const featuredDialogues = useMemo(() => [
    {
      id: '1',
      title: '关于恐龙的对话',
      preview: '小朋友问：恐龙为什么会灭绝呢？小智回答：因为很久以前...',
      date: '2024-02-10',
    },
    {
      id: '2',
      title: '睡前故事',
      preview: '小智：小明，今天想听什么故事呢？小朋友：想听王子和公主的故事...',
      date: '2024-02-08',
    },
  ], []);

  const onRefresh = async () => {
    setRefreshing(true);
    await new Promise(r => setTimeout(r, 1000));
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🌱 成长档案</Text>
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={() => {}}
        >
          <Text style={styles.shareBtnText}>分享</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <ChildInfoCard child={currentChild} />

        <GrowthStatsCard
          habitCompletion={habitCompletion}
          totalTasks={tasks.length}
          dialogueDays={dialogueDays}
          medalCount={medalCount}
          totalPoints={account?.totalPoints || 0}
        />

        <MilestonesTimeline
          milestones={milestones}
          onPress={(m) => console.log('milestone pressed:', m)}
        />

        <FeaturedDialoguesCard
          dialogues={featuredDialogues}
          onPress={(id) => router.push(`/chat/session/${id}` as any)}
        />

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ============== 样式 ==============

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  shareBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: palette.brandLight,
    borderRadius: radius.card,
  },
  shareBtnText: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
  },
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.medium,
  },
  cardTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.md,
  },
  childHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  childInfo: {
    flex: 1,
  },
  childName: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  childMeta: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  editBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: palette.bg.page,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  editBtnText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  childStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: palette.border.light,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  statCell: {
    width: '33.333%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  statIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statIcon: {
    fontSize: 22,
  },
  statCellValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  statCellLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    textAlign: 'center',
  },
  milestoneItem: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  milestoneLeft: {
    alignItems: 'center',
    marginRight: spacing.md,
  },
  milestoneDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.bg.page,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.border.light,
  },
  milestoneDotAchieved: {
    backgroundColor: palette.brandLight,
    borderColor: palette.brand,
  },
  milestoneDotIcon: {
    fontSize: 20,
  },
  milestoneLine: {
    width: 2,
    flex: 1,
    backgroundColor: palette.border.light,
    marginVertical: 4,
    minHeight: 20,
  },
  milestoneContent: {
    flex: 1,
    paddingBottom: spacing.md,
  },
  milestoneTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  milestoneTitlePending: {
    color: palette.text.secondary,
  },
  milestoneDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: 2,
  },
  milestoneDate: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  emptyMilestone: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.xs,
  },
  emptyHint: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },
  dialogueItem: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  dialogueIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  dialogueContent: {
    flex: 1,
  },
  dialogueTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  dialoguePreview: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: 4,
    lineHeight: 18,
  },
  dialogueDate: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
});
