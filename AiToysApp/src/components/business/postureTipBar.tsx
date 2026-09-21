/**
 * 坐姿提示条组件
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import type { PostureStatus } from '@/types';
import { getPostureReminderMessage } from '@/types/posture.types';
import { getPostureStatusLabel } from '@/types/chat.types';

interface PostureTipBarProps {
  status: PostureStatus;
  age: number;
  duration?: number;
  style?: ViewStyle;
}

export const PostureTipBar: React.FC<PostureTipBarProps> = ({
  status,
  age,
  duration,
  style,
}) => {
  const isNormal = status === 'normal';
  const message = getPostureReminderMessage(status, age);
  
  const getBackgroundColor = () => {
    switch (status) {
      case 'normal':
        return '#E8F5E9';
      case 'low_head':
        return '#FFF3E0';
      case 'hunchback':
        return '#FFEBEE';
      case 'lying':
        return '#FFCDD2';
      default:
        return '#F5F5F5';
    }
  };

  const getTextColor = () => {
    switch (status) {
      case 'normal':
        return '#4CAF50';
      case 'low_head':
        return '#FF9800';
      case 'hunchback':
        return '#F44336';
      case 'lying':
        return '#D32F2F';
      default:
        return '#666';
    }
  };

  const getIcon = () => {
    switch (status) {
      case 'normal':
        return '👍';
      case 'low_head':
        return '👀';
      case 'hunchback':
        return '😟';
      case 'lying':
        return '🛋️';
      default:
        return '❓';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: getBackgroundColor() }, style]}>
      <Text style={styles.icon}>{getIcon()}</Text>
      <View style={styles.content}>
        <Text style={[styles.message, { color: getTextColor() }]}>{message}</Text>
        <Text style={[styles.status, { color: getTextColor() }]}>
          {getPostureStatusLabel(status)}
          {duration !== undefined && ` · ${duration}秒`}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  icon: {
    fontSize: 28,
    marginRight: 10,
  },
  content: {
    flex: 1,
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  status: {
    fontSize: 12,
    opacity: 0.8,
  },
});
