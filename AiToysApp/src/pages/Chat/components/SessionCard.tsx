/**
 * SessionCard - 单个会话卡片
 *
 * 视觉：
 *  - 标题行（粗体 / 单行省略）
 *  - 时间 + 消息数 + 设备名
 *  - 右侧箭头
 *
 * 整卡片可点击；可作为 FlatList 的 renderItem
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { sessionCardStyles } from '../styles';
import { formatSessionTime } from '../utils';
import type { ChatSession } from '../api';

interface Props {
  session: ChatSession;
  onPress: () => void;
}

export const SessionCard = React.memo(function SessionCard({
  session,
  onPress,
}: Props) {
  const title = session.title || '未命名对话';
  const time = formatSessionTime(session.createdAt);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={sessionCardStyles.card}
    >
      <View style={sessionCardStyles.titleRow}>
        <Text style={sessionCardStyles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={sessionCardStyles.arrow}>›</Text>
      </View>
      <View style={sessionCardStyles.metaRow}>
        <Text style={sessionCardStyles.metaText}>{time}</Text>
        <Text style={sessionCardStyles.metaText}>
          <Text style={sessionCardStyles.metaIcon}>💬</Text>
          {session.messageCount}条
        </Text>
        <Text style={sessionCardStyles.metaText}>
          设备：{session.deviceName}
        </Text>
      </View>
    </TouchableOpacity>
  );
});
