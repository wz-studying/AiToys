/**
 * 打卡卡片组件
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import type { HabitTask, CheckInStatus } from '@/types';
import { getTaskTypeIcon, getTaskTypeColor } from '@/types/habit.types';

interface HabitCardProps {
  task: HabitTask;
  checkInStatus?: CheckInStatus;
  onPress?: () => void;
  style?: ViewStyle;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  task,
  checkInStatus,
  onPress,
  style,
}) => {
  const typeColor = getTaskTypeColor(task.type);
  const typeIcon = getTaskTypeIcon(task.type);
  
  const getStatusInfo = () => {
    switch (checkInStatus) {
      case 'completed':
        return { text: '已完成', color: '#4CAF50', bgColor: '#E8F5E9' };
      case 'missed':
        return { text: '未完成', color: '#999', bgColor: '#F5F5F5' };
      case 'pending':
        return { text: '待打卡', color: '#FF9800', bgColor: '#FFF3E0' };
      default:
        return { text: '未开始', color: '#999', bgColor: '#F5F5F5' };
    }
  };

  const statusInfo = checkInStatus ? getStatusInfo() : null;

  return (
    <TouchableOpacity 
      style={[styles.container, style]} 
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: typeColor + '20' }]}>
        <Text style={styles.icon}>{typeIcon}</Text>
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{task.name}</Text>
        <Text style={styles.description} numberOfLines={1}>
          {task.description || '坚持完成可获得积分奖励'}
        </Text>
        <View style={styles.footer}>
          <Text style={[styles.points, { color: typeColor }]}>
            +{task.points}积分/次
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
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.05)',
    elevation: 2,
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
  description: {
    fontSize: 13,
    color: '#999',
    marginBottom: 6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
});
