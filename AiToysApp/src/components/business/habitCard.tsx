/**
 * 打卡卡片组件
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import type { TaskListItem, CheckInStatus } from '@/api/habitTypes';
import { boxShadowOf } from '@/styles/shadow';

interface HabitCardProps {
  task: TaskListItem;
  checkInStatus?: CheckInStatus;
  onPress?: () => void;
  onCheckIn?: () => void;
  style?: ViewStyle;
}

const TYPE_COLORS: Record<number, string> = {
  0: '#6C5CE7', // 默认紫色
};

const TYPE_ICONS: Record<number, string> = {
  0: '📋',
};

function getTypeColor(taskName: string): string {
  const lower = taskName.toLowerCase();
  if (lower.includes('睡') || lower.includes('早起')) return '#6C5CE7';
  if (lower.includes('洗') || lower.includes('刷牙')) return '#00B894';
  if (lower.includes('读') || lower.includes('学习') || lower.includes('书')) return '#0984E3';
  if (lower.includes('跳') || lower.includes('运动') || lower.includes('跑')) return '#FDCB6E';
  if (lower.includes('眼') || lower.includes('坐姿') || lower.includes('远眺')) return '#E17055';
  return '#6C5CE7';
}

function getTypeIcon(taskName: string): string {
  const lower = taskName.toLowerCase();
  if (lower.includes('睡') || lower.includes('早起')) return '🌙';
  if (lower.includes('洗') || lower.includes('刷牙')) return '🧼';
  if (lower.includes('读') || lower.includes('学习') || lower.includes('书')) return '📚';
  if (lower.includes('跳') || lower.includes('运动') || lower.includes('跑')) return '🏃';
  if (lower.includes('眼') || lower.includes('坐姿') || lower.includes('远眺')) return '👀';
  return '📋';
}

const STATUS_CONFIG: Record<string, { text: string; color: string; bgColor: string }> = {
  completed: { text: '已完成', color: '#4CAF50', bgColor: '#E8F5E9' },
  missed:    { text: '未完成', color: '#999',   bgColor: '#F5F5F5' },
  pending:   { text: '待打卡', color: '#FF9800', bgColor: '#FFF3E0' },
};

export const HabitCard: React.FC<HabitCardProps> = ({
  task,
  checkInStatus,
  onPress,
  onCheckIn,
  style,
}) => {
  const typeColor = getTypeColor(task.taskName);
  const typeIcon = getTypeIcon(task.taskName);
  const statusInfo = checkInStatus ? STATUS_CONFIG[checkInStatus] : null;
  const isPaused = task.status === 2;

  return (
    <TouchableOpacity
      style={[styles.container, isPaused && styles.containerPaused, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress && !onCheckIn}
    >
      <View style={[styles.iconContainer, { backgroundColor: typeColor + '20' }]}>
        <Text style={styles.icon}>{typeIcon}</Text>
      </View>

      <View style={styles.content}>
        <Text style={[styles.name, isPaused && styles.textPaused]} numberOfLines={1}>
          {task.taskName}
          {isPaused && ' · 已暂停'}
        </Text>
        {task.taskDesc ? (
          <Text style={styles.description} numberOfLines={1}>{task.taskDesc}</Text>
        ) : null}
        <View style={styles.footer}>
          <Text style={[styles.points, { color: typeColor }]}>
            +{task.rewardPoints}积分/次
          </Text>
          {statusInfo && (
            <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
              <Text style={[styles.statusText, { color: statusInfo.color }]}>
                {statusInfo.text}
              </Text>
            </View>
          )}
        </View>
      </View>

      {onCheckIn && !isPaused && (
        <TouchableOpacity
          style={[
            styles.checkBtn,
            checkInStatus === 'completed' && styles.checkBtnDone,
          ]}
          onPress={onCheckIn}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.checkBtnText,
              checkInStatus === 'completed' && styles.checkBtnTextDone,
            ]}
          >
            {checkInStatus === 'completed' ? '✓' : '打卡'}
          </Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    boxShadow: boxShadowOf({ y: 1, blur: 4, color: '#000', opacity: 0.05 }),
    elevation: 2,
  },
  containerPaused: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  textPaused: {
    color: '#999',
  },
  description: {
    fontSize: 13,
    color: '#999',
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  points: {
    fontSize: 13,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  checkBtn: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 8,
  },
  checkBtnDone: {
    backgroundColor: '#E8F5E9',
  },
  checkBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  checkBtnTextDone: {
    color: '#4CAF50',
  },
});
