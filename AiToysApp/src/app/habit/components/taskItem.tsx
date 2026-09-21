/**
 * TaskItem
 *
 * 单条任务卡片
 * - 任务图标（Emoji）
 * - 任务名称 + 激励语
 * - 奖励积分（⭐ +N分）
 * - 状态：已完成显示 ✅ + 时间；待完成显示 ⏳ + "我完成啦！" 按钮
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - taskName        ↔ habit_task.task_name
 *  - taskDesc        ↔ habit_task.task_desc
 *  - remindTime      ↔ habit_task.remind_time
 *  - rewardPoints    ↔ habit_task.reward_points
 *  - checkInStatus   ↔ habit_record.is_finish（按日期聚合）
 *  - completedAt     ↔ habit_record.finish_time
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { habitStyles } from '../styles';

interface Props {
  taskId?: number;
  taskName: string;
  taskDesc?: string;
  /** 任务图标 emoji */
  icon?: string;
  /** 激励语（小字） */
  encouragement?: string;
  /** 奖励积分 */
  rewardPoints?: number;
  /** 是否已完成 */
  isCompleted: boolean;
  /** 完成时间（如已完成） */
  completedAt?: string;
  /** 点击"我完成啦" */
  onCheckin?: () => void;
  /** 提交中的 loading */
  checking?: boolean;
}

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  } catch {
    return '';
  }
}

export const TaskItem = React.memo(function TaskItem({
  taskId,
  taskName,
  taskDesc,
  icon,
  encouragement,
  rewardPoints,
  isCompleted,
  completedAt,
  onCheckin,
  checking,
}: Props) {
  const router = useRouter();
  const [pressed, setPressed] = useState(false);

  const handleCardPress = () => {
    if (taskId == null) return;
    router.push(`/habit/detail/${taskId}` as any);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handleCardPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        habitStyles.taskCard,
        pressed && habitStyles.taskCardPressed,
        isCompleted && habitStyles.taskCardCompleted,
      ]}
    >
      {/* 图标 */}
      <View style={habitStyles.taskIconWrap}>
        <Text style={habitStyles.taskIcon}>{icon ?? '📌'}</Text>
      </View>

      {/* 任务信息 */}
      <View style={habitStyles.taskBody}>
        <Text style={habitStyles.taskName} numberOfLines={1}>
          {taskName}
        </Text>
        {!!encouragement && (
          <Text style={habitStyles.taskEncourage} numberOfLines={1}>
            {encouragement}
          </Text>
        )}
        {rewardPoints ? (
          <View style={habitStyles.taskReward}>
            <Text style={habitStyles.taskRewardText}>⭐ +{rewardPoints}分</Text>
          </View>
        ) : null}
      </View>

      {/* 右侧状态 / 操作 */}
      <View style={habitStyles.taskRight}>
        {isCompleted ? (
          <View>
            <View style={habitStyles.taskStatusDone}>
              <Text style={{ fontSize: 16 }}>✅</Text>
              <Text style={habitStyles.taskStatusDoneText}>完成啦</Text>
            </View>
            {!!completedAt && (
              <Text style={habitStyles.taskStatusDoneTime}>
                {formatTime(completedAt)}
              </Text>
            )}
          </View>
        ) : (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={habitStyles.taskPendingText}>小目标</Text>
            <TouchableOpacity
              style={[
                habitStyles.taskCheckinBtn,
                checking && { opacity: 0.6 },
              ]}
              onPress={onCheckin}
              activeOpacity={0.8}
              disabled={checking}
            >
              <Text style={habitStyles.taskCheckinBtnText}>
                {checking ? '打卡中…' : '打卡 ✨'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
});
