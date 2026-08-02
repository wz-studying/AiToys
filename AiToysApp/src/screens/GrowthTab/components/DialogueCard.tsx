/**
 * 童言无忌对话卡片
 *
 * 展示今日最新一条对话（按时间排序后取最后一个 child+ai pair）。
 * - 孩子消息：蓝色气泡，靠左，前缀 👦 孩子名
 * - 小智消息：橙色气泡，靠右，前缀 🤖 小智
 * - 底部：左侧时间 + 右侧"播放录音"/"查看完整对话"按钮（按 hasAudio 分支）
 * - 空状态：🌱 主副双行文案
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '@/theme';
import type { Dialogue, DialogueMessage } from '@/types/state.types';
import { getLatestMessages } from './dialogueData';
import { useUserStore } from '@/store/useUserStore';

interface DialogueCardProps {
  /** 外部注入时优先使用，便于以后切换为 API */
  messages?: DialogueMessage[];
  /** 外部注入完整对话，便于拿 hasAudio + 第一条消息时间 */
  dialogue?: Dialogue;
}

export function DialogueCard({ messages: propMessages, dialogue: propDialogue }: DialogueCardProps) {
  const childName = useUserStore(state => state.childName);
  const latest = getLatestMessages();

  const messages = propMessages ?? latest.messages;
  const hasMessages = messages.length > 0;
  // 默认走 mock 取最新那条对话（拿 hasAudio + 第一条消息时间）
  const fallbackDialogue = latest.dialogues.length > 0 ? latest.dialogues[latest.dialogues.length - 1] : null;
  const activeDialogue = propDialogue ?? fallbackDialogue;

  // 只取最新一条对话的最后两条 child/ai 消息（形成一对气泡）
  const displayMessages = useMemo(() => {
    if (messages.length === 0) return [];
    return messages.slice(-2);
  }, [messages]);

  // 底部左侧时间：取第一条消息时间；右侧按钮按 hasAudio 分支
  const firstMessageTime = activeDialogue?.messages[0]?.time ?? '';
  const hasAudio = activeDialogue?.hasAudio ?? false;

  const handleActionPress = () => {
    if (hasAudio) {
      console.log('播放录音');
    } else {
      console.log('查看完整对话');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📻 今日童言无忌 🎵</Text>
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

          {/* 底部分割线 */}
          <View style={styles.divider} />

          {/* 底部操作区：左侧时间 + 右侧按钮 */}
          <View style={styles.footer}>
            <Text style={styles.footerTime}>
              {firstMessageTime ? `🕐 ${firstMessageTime}` : ''}
            </Text>
            <TouchableOpacity
              style={styles.footerButton}
              activeOpacity={0.7}
              onPress={handleActionPress}
            >
              <Text style={styles.footerButtonText}>
                {hasAudio ? '▶ 播放录音' : '💬 查看完整对话'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>🌱</Text>
          <Text style={styles.emptyTitle}>
            {childName} 今天还在和小智交朋友，多聊聊天吧！
          </Text>
          <Text style={styles.emptySubtitle}>
            让小智陪孩子说说话，精彩对话会出现在这里 ✨
          </Text>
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
    backgroundColor: theme.colors.childBubble,
    borderBottomLeftRadius: 4,
  },
  aiBubble: {
    backgroundColor: theme.colors.aiBubble,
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

  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
  },
  footerTime: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  footerButton: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  footerButtonText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: '600',
  },

  empty: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 36,
    marginBottom: theme.spacing.sm,
  },
  emptyTitle: {
    fontSize: 14,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
