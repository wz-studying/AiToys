/**
 * 坐姿提示条组件
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import type { PostureStatus } from '@/types/posture.types';
import { getPostureReminderMessage, getPostureStatusLabel } from '@/types/posture.types';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

interface PostureTipBarProps {
  status: PostureStatus;
  age: number;
  duration?: number;
  style?: ViewStyle;
}

function bgOf(c: SemanticColors, status: PostureStatus): string {
  switch (status) {
    case 'normal':
      return c.tints.green;
    case 'low_head':
      return c.tints.amber;
    case 'hunchback':
    case 'lying':
      return c.dangerTint;
    default:
      return c.cardAlt;
  }
}

function fgOf(c: SemanticColors, status: PostureStatus): string {
  switch (status) {
    case 'normal':
      return c.success;
    case 'low_head':
      return c.warning;
    case 'hunchback':
    case 'lying':
      return c.danger;
    default:
      return c.textSecondary;
  }
}

function iconOf(status: PostureStatus): string {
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
}

export const PostureTipBar: React.FC<PostureTipBarProps> = ({ status, age, duration, style }) => {
  const styles = useStyles();
  const c = useSemanticColors();
  const message = getPostureReminderMessage(status, age);
  const fg = fgOf(c, status);

  return (
    <View style={[styles.container, { backgroundColor: bgOf(c, status) }, style]}>
      <Text style={styles.icon}>{iconOf(status)}</Text>
      <View style={styles.content}>
        <Text style={[styles.message, { color: fg }]}>{message}</Text>
        <Text style={[styles.status, { color: fg }]}>
          {getPostureStatusLabel(status)}
          {duration !== undefined && ` · ${duration}秒`}
        </Text>
      </View>
    </View>
  );
};

const makeStyles = (_c: SemanticColors) =>
  StyleSheet.create({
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

const useStyles = createThemedStyles(makeStyles);
