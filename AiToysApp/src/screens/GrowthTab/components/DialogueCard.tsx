/**
 * 童言无忌对话卡片
 *
 * 展示今日最新一条对话（按时间排序后取最后一个 child+ai pair）。
 * - 孩子消息：蓝色气泡，靠左，前缀 👦 孩子名
 * - 小智消息：橙色气泡，靠右，前缀 🤖 小智
 * - 底部："查看完整对话 →"
 * - 空状态："🌱 孩子还在和小智交朋友"
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '@/theme';
import type { DialogueMessage } from '@/types/state.types';
import { getLatestMessages } from './dialogueData';
import { useUserStore } from '@/store/useUserStore';

interface DialogueCardProps {
  /** 外部注入时优先使用，便于以后切换为 API */
  messages?: DialogueMessage[];
}

export function DialogueCard({ messages: propMessages }: DialogueCardProps) {
  const childName = useUserStore(state => state.childName);
  const latest = getLatestMessages();

  const messages = propMessages ?? latest.messages;
  const hasMessages = messages.length > 0;

  // 只取最新一条对话的最后两条 child/ai 消息（形成一对气泡）
  const displayMessages = useMemo(() => {
    if (messages.length === 0) return [];
    // 取尾部 2 条：保证有 child -> ai 的回环
    return messages.slice(-2);
  }, [messages]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📻 今日童言无忌</Text>
      </View>

      {hasMessages ? (
        <View style={styles.content}>
          {displayMessages.map((m, idx) => {
            const isChild = m.speaker === 'child';
            const showLabel = idx === 0 || displayMessages.length <= 2;
            return (
              <View
                key={m.id}
                style={[styles.row, isChild ? styles.childRow : styles.aiRow]}
              >
                <View
                  style={[styles.bubble, isChild ? styles.childBubble : styles.aiBubble]}
                >
                  {showLabel && (
                    <Text
                      style={[
                        styles.speakerLabel,
                        isChild ? styles.childLabel : styles.aiLabel,
                      ]}
                    >
                      {isChild ? `👦 ${childName}` : '🤖 小智'}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.messageText,
                      isChild ? styles.childText : styles.aiText,
                    ]}
                  >
                    "{m.text}"
                  </Text>
                </View>
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.footerLink}
            activeOpacity={0.7}
            onPress={() => console.log('跳转对话详情页')}
          >
            <Text style={styles.footerLinkText}>查看完整对话 →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>🌱 孩子还在和小智交朋友</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.md,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  row: { marginBottom: theme.spacing.sm },
  childRow: { alignItems: 'flex-start' },
  aiRow: { alignItems: 'flex-end' },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },
  childBubble: {
    backgroundColor: '#E8F4FD',
    borderBottomLeftRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#FFEDE0',
    borderBottomRightRadius: 4,
  },
  speakerLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  childLabel: { color: theme.colors.secondary },
  aiLabel: { color: theme.colors.primary, textAlign: 'right' },
  messageText: { fontSize: 14, lineHeight: 20 },
  childText: { color: theme.colors.text },
  aiText: { color: theme.colors.text },

  footerLink: {
    alignSelf: 'flex-end',
    paddingTop: theme.spacing.xs,
  },
  footerLinkText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: '500',
  },

  empty: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
});
