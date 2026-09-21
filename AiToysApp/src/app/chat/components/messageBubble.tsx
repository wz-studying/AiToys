/**
 * MessageBubble - 单条消息气泡
 *
 * - 用户消息：右对齐 + 蓝色气泡 + 文字色白色 + 头像👶
 * - AI 消息：左对齐 + 白色卡片气泡 + 文字深色 + 头像🧸
 * - 附语音时，文字下方渲染 AudioPlayer
 * - 气泡下方显示时间 HH:mm
 * - ❤️ 收藏按钮（任务规范：童言无忌标记）
 *   - 仅用户消息（role=user）显示，让家长标记孩子说的有趣的话
 *   - 已标记 → ❤️，未标记 → 🤍（空心）
 */

import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { bubbleStyles } from '../styles';
import { formatClock } from '../utils';
import type { ExtendedMessage } from '@/api/aiChatApi';
import { AudioPlayer } from './audioPlayer';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { useChildStore } from '@/store/useChildStore';
import { toast } from '@/store/useToastStore';

interface Props {
  message: ExtendedMessage;
  childAvatar?: string | null;
  aiAvatar?: string | null;
  /** 所属 sessionId（用于 FavoriteQuote 标记） */
  sessionId?: string | null;
}

export const MessageBubble = React.memo(function MessageBubble({
  message,
  childAvatar,
  aiAvatar,
  sessionId,
}: Props) {
  const isUser = message.role === 'user';
  const childId = useChildStore((s) => s.currentChild?.id ?? null);
  // 直接订阅 byChild，避免 selector 内创建新 Set 触发无限循环
  const byChild = useFavoriteQuoteStore((s) => s.byChild);
  const mark = useFavoriteQuoteStore((s) => s.mark);
  const unmark = useFavoriteQuoteStore((s) => s.unmark);
  const isMarked =
    childId != null && (byChild[childId] ?? []).some((x) => x.id === message.id);

  const handleToggleFavorite = useCallback(() => {
    if (!childId) {
      toast.warning('请先选择孩子');
      return;
    }
    if (isMarked) {
      unmark(childId, message.id);
      toast.info('已取消收藏');
    } else {
      mark({
        id: message.id,
        childId,
        sessionId: sessionId ?? message.sessionId,
        role: (message.role === 'system' ? 'assistant' : message.role) as 'user' | 'assistant',
        content: message.content,
        createdAt: message.createdAt,
      });
      toast.success('❤️ 已收藏到「童言无忌」');
    }
  }, [childId, isMarked, message, sessionId, mark, unmark]);

  return (
    <View
      style={[
        bubbleStyles.row,
        isUser ? bubbleStyles.rowUser : bubbleStyles.rowAi,
      ]}
    >
      {!isUser ? (
        <View style={[bubbleStyles.avatar, bubbleStyles.avatarAi]}>
          <Text style={bubbleStyles.avatarText}>{aiAvatar ?? '🧸'}</Text>
        </View>
      ) : null}

      <View style={bubbleStyles.bubbleWrap}>
        <View
          style={[
            bubbleStyles.bubble,
            isUser ? bubbleStyles.bubbleUser : bubbleStyles.bubbleAi,
          ]}
        >
          <Text
            style={[
              bubbleStyles.bubbleText,
              isUser ? bubbleStyles.bubbleTextUser : bubbleStyles.bubbleTextAi,
            ]}
          >
            {message.content}
          </Text>
          {message.audioUrl ? (
            <AudioPlayer
              audioUrl={message.audioUrl}
              audioDuration={message.audioDuration}
              isUser={isUser}
            />
          ) : null}
        </View>
        <Text
          style={[
            bubbleStyles.timeText,
            !isUser && bubbleStyles.timeTextAi,
          ]}
        >
          {formatClock(message.createdAt)}
        </Text>
        {/* 收藏按钮（任务规范：童言无忌 ❤️ 标记）
            - 仅用户消息（孩子）显示
            - 已收藏 → ❤️ 红心；未收藏 → 🤍 空心 */}
        {isUser ? (
          <TouchableOpacity
            style={bubbleStyles.heartRow}
            onPress={handleToggleFavorite}
            activeOpacity={0.6}
            hitSlop={6}
            accessibilityLabel={isMarked ? '取消收藏' : '收藏到童言无忌'}
          >
            <Text style={bubbleStyles.heartText}>
              {isMarked ? '❤️' : '🤍'}
            </Text>
            {isMarked ? (
              <Text style={bubbleStyles.heartHint}>已收藏</Text>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {isUser ? (
        <View style={[bubbleStyles.avatar, bubbleStyles.avatarUser]}>
          <Text style={bubbleStyles.avatarText}>{childAvatar ?? '👶'}</Text>
        </View>
      ) : null}
    </View>
  );
});
