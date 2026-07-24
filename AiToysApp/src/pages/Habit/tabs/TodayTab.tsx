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

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { habitStyles } from '../styles';
import { useTodayCheckin } from '../hooks/useTodayCheckin';
import { TaskItem } from '../components/TaskItem';
import { SkeletonList } from '@/components/common/Skeleton';
import { ScenarioEmpty } from '@/components/common/ScenarioEmpty';
import {
  CheckinCelebration,
  useCheckinCelebration,
} from '@/components/common/CheckinCelebration';
import { HABIT, EMPTY, MSG } from '@/copy/messages';
import { toast } from '@/store/useToastStore';
import { useChildStore, usePointsStore, useAlertStore } from '@/store';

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

export function TodayTab({ childId }: TodayTabProps) {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { addPoints, addLocalTransaction } = usePointsStore();
  const { markHabitAlertsResolved } = useAlertStore();
  const { data, loading, refreshing, refresh, submitCheckin } = useTodayCheckin(childId);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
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
        // 同步积分到 store，积分页能立即看到分数变化
        const targetChildId = childId ?? currentChild?.id ?? null;
        if (targetChildId) {
          void addPoints(
            targetChildId,
            rewardPoints,
            `完成任务：${taskName}`,
          );
          // 把这条加分记录同步到积分页明细（顶部立即可见）
          addLocalTransaction({
            childId: targetChildId,
            amount: rewardPoints,
            type: 'TASK_REWARD',
            remark: `完成任务：${taskName}`,
          });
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
    [submittingId, submitCheckin, show, childId, currentChild?.id, addPoints, addLocalTransaction, markHabitAlertsResolved],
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

  const tasks = data?.tasks ?? [];
  const completed = data?.completedCount ?? 0;
  const total = data?.totalDue ?? 0;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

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

        {/* 进度卡片 */}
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
            icon={EMPTY.Habit.icon}
            iconBg="#4DB6AC"
            title={HABIT.NoTasksTitle}
            description={HABIT.NoTasksDesc}
            actionText={HABIT.NoTasksAction}
            onAction={() => router.push('/habit/task/create' as any)}
          />
        )}

        {/* 任务列表 */}
        {tasks.length > 0 &&
          tasks.map((t) => (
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
      </ScrollView>

      {/* 打卡完成激励动画 */}
      <CheckinCelebration {...celebrationProps} visible={isVisible} />
    </View>
  );
}
