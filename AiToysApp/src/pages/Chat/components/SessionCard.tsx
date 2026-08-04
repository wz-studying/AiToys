/**
 * SessionCard - 单个会话卡片
 *
 * 视觉：
 *  - 标题行（粗体 / 单行省略）
 *  - 时间 + 消息数 + 音频标记
 *  - 内容预览（最新一条消息的截取）
 *  - 右侧箭头
 *
 * 整卡片可点击；可作为 FlatList / SectionList 的 renderItem
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { sessionCardStyles } from '../styles';
import { formatSessionTime } from '../utils';
import type { ChatSession } from '../api';

interface Props {
  session: ChatSession;
  /** 最新一条消息预览（来自父组件注入） */
  previewText?: string;
  /** 是否包含音频（来自父组件注入） */
  hasAudio?: boolean;
  /** 是否有珍藏的童言（来自父组件注入） */
  hasFavorites?: boolean;
  onPress: () => void;
  /** 长按重命名（可选，未传则不触发） */
  onLongPress?: () => void;
}

export const SessionCard = React.memo(function SessionCard({
  session,
  previewText,
  hasAudio,
  hasFavorites,
  onPress,
  onLongPress,
}: Props) {
  const isUntitled = !session.title;
  const title = session.title || '未命名对话';
  const time = formatSessionTime(session.createdAt);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={400}
      style={sessionCardStyles.card}
    >
      <View style={sessionCardStyles.titleRow}>
        <Text
          style={[
            sessionCardStyles.title,
            isUntitled && sessionCardStyles.titleUntitled,
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {isUntitled ? (
          <Text style={sessionCardStyles.renameHint}>长按重命名</Text>
        ) : null}
        {hasFavorites ? (
          <Text style={sessionCardStyles.favDot}>❤️</Text>
        ) : null}
        {hasAudio ? (
          <Text style={sessionCardStyles.audioDot}>🎵</Text>
        ) : null}
        <Text style={sessionCardStyles.arrow}>›</Text>
      </View>
      <View style={sessionCardStyles.metaRow}>
        <Text style={sessionCardStyles.metaText}>{time}</Text>
        <Text style={sessionCardStyles.metaText}>
          <Text style={sessionCardStyles.metaIcon}>💬</Text>
          {session.messageCount}条
        </Text>
      </View>
      {previewText ? (
        <Text style={sessionCardStyles.previewText} numberOfLines={1}>
          {previewText}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
});
