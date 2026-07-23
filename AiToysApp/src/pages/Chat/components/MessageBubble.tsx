/**
 * MessageBubble - 单条消息气泡
 *
 * - 用户消息：右对齐 + 蓝色气泡 + 文字色白色 + 头像👶
 * - AI 消息：左对齐 + 白色卡片气泡 + 文字深色 + 头像🧸
 * - 附语音时，文字下方渲染 AudioPlayer
 * - 气泡下方显示时间 HH:mm
 */

import React from 'react';
import { View, Text } from 'react-native';
import { bubbleStyles } from '../styles';
import { formatClock } from '../utils';
import type { ExtendedMessage } from '@/api/aiChat';
import { AudioPlayer } from './AudioPlayer';

interface Props {
  message: ExtendedMessage;
  childAvatar?: string | null;
  aiAvatar?: string | null;
}

export const MessageBubble = React.memo(function MessageBubble({
  message,
  childAvatar,
  aiAvatar,
}: Props) {
  const isUser = message.role === 'user';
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
      </View>

      {isUser ? (
        <View style={[bubbleStyles.avatar, bubbleStyles.avatarUser]}>
          <Text style={bubbleStyles.avatarText}>{childAvatar ?? '👶'}</Text>
        </View>
      ) : null}
    </View>
  );
});
