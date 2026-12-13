/**
 * AI对话气泡组件
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import type { ChatMessage } from '@/types';
import { formatRelativeTime } from '@/utils';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
interface ChatBubbleProps {
  message: ChatMessage;
  showTime?: boolean;
  style?: ViewStyle;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  showTime = true,
  style,
}) => {
  const styles = useStyles();

  const isUser = message.sender === 'user';
  const isSystem = message.sender === 'system';

  if (isSystem) {
    return (
      <View style={[styles.systemContainer, style]}>
        <Text style={styles.systemText}>{message.content}</Text>
        {showTime && (
          <Text style={styles.timeText}>{formatRelativeTime(message.createdAt)}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.aiContainer, style]}>
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
        <Text style={[styles.content, isUser ? styles.userContent : styles.aiContent]}>
          {message.content}
        </Text>
      </View>
      
      {/* 元数据展示 */}
      {message.metadata && (
        <View style={styles.metadata}>
          {message.metadata.pointsAwarded && message.metadata.pointsAwarded > 0 && (
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsText}>+{message.metadata.pointsAwarded}积分</Text>
            </View>
          )}
          {message.metadata.taskName && (
            <View style={styles.taskBadge}>
              <Text style={styles.taskText}>完成: {message.metadata.taskName}</Text>
            </View>
          )}
        </View>
      )}
      
      {showTime && (
        <Text style={[styles.timeText, isUser && styles.userTimeText]}>
          {formatRelativeTime(message.createdAt)}
        </Text>
      )}
    </View>
  );
};

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    marginVertical: 6,
    paddingHorizontal: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  aiContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: c.info,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: c.cardAlt,
    borderBottomLeftRadius: 4,
  },
  content: {
    fontSize: 16,
    lineHeight: 22,
  },
  userContent: {
    color: c.textInverse,
  },
  aiContent: {
    color: c.textPrimary,
  },
  metadata: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 6,
  },
  pointsBadge: {
    backgroundColor: c.tints.amber,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pointsText: {
    fontSize: 12,
    color: c.warning,
    fontWeight: '500',
  },
  taskBadge: {
    backgroundColor: c.tints.green,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  taskText: {
    fontSize: 12,
    color: c.success,
  },
  timeText: {
    fontSize: 11,
    color: c.textTertiary,
    marginTop: 4,
  },
  userTimeText: {
    textAlign: 'right',
  },
  systemContainer: {
    alignItems: 'center',
    marginVertical: 8,
    paddingHorizontal: 20,
  },
  systemText: {
    fontSize: 13,
    color: c.textTertiary,
    textAlign: 'center',
  },
});

const useStyles = createThemedStyles(makeStyles);
