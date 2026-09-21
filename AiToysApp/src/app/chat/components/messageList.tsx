/**
 * MessageList - 消息流组件
 *
 * 数据流：
 *  - messages 已按时间正序（oldest → newest）
 *  - render 时按日期插入分隔线
 *  - 在最顶部（ListHeader）显示"加载更早 / 已加载全部 / 加载中"
 *  - 加载更早后用 onContentSizeChange + scrollToOffset 维持原视觉位置
 *  - 滚动到非底部时显示"回到最新"FAB
 */

import React, { useCallback, useRef } from 'react';
import {
  FlatList,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import type { ExtendedMessage } from '@/api/aiChatApi';
import { detailStyles } from '../styles';
import { estimateBubbleHeight, formatYmd } from '../utils';
import { MessageBubble } from './messageBubble';
import { DateSeparator } from './dateSeparator';

export type ListItem =
  | { type: 'day'; id: string; date: string }
  | { type: 'msg'; id: string; msg: ExtendedMessage };

interface Props {
  messages: ExtendedMessage[];
  loadingMore: boolean;
  hasMore: boolean;
  loading?: boolean;
  onLoadEarlier: () => void;
  childAvatar?: string | null;
  aiAvatar?: string | null;
  sessionId?: string | null;
  onScrollAwayFromBottom?: (away: boolean) => void;
  scrollToBottomTrigger?: number;
}

/** 把消息扁平化为列表项（按日期插入分隔线）*/
export function buildListItems(messages: ExtendedMessage[]): ListItem[] {
  const items: ListItem[] = [];
  let lastDay = '';
  messages.forEach((m, idx) => {
    const day = formatYmd(m.createdAt);
    if (day !== lastDay) {
      items.push({ type: 'day', id: `day_${day}_${idx}`, date: m.createdAt });
      lastDay = day;
    }
    items.push({ type: 'msg', id: m.id, msg: m });
  });
  return items;
}

const ITEM_HEADER = 44;

function getItemLayout(
  _data: ArrayLike<ListItem> | null | undefined,
  index: number,
) {
  let offset = 0;
  if (!_data) return { length: 70, offset: 0, index };
  const arr = _data as ListItem[];
  for (let i = 0; i < index && i < arr.length; i++) {
    const it = arr[i];
    if (it.type === 'day') offset += ITEM_HEADER;
    else offset += estimateBubbleHeight(it.msg.content, !!it.msg.audioUrl);
  }
  const cur = arr[index];
  const length = !cur
    ? 70
    : cur.type === 'day'
      ? ITEM_HEADER
      : estimateBubbleHeight(cur.msg.content, !!cur.msg.audioUrl);
  return { length, offset, index };
}

function keyExtractor(item: ListItem) {
  return item.id;
}

export const MessageList = React.memo(function MessageList({
  messages,
  loadingMore,
  hasMore,
  loading,
  onLoadEarlier,
  childAvatar,
  aiAvatar,
  sessionId,
  onScrollAwayFromBottom,
  scrollToBottomTrigger,
}: Props) {
  const data = buildListItems(messages);
  const listRef = useRef<FlatList<ListItem>>(null);
  const prevLenRef = useRef(data.length);
  const prependHeightRef = useRef(0);

  /** 加载更早时记录要"补偿"的偏移量 */
  const handleLoadEarlier = useCallback(() => {
    if (loadingMore || !hasMore) return;
    prependHeightRef.current = 0;
    prevLenRef.current = data.length;
    onLoadEarlier();
  }, [loadingMore, hasMore, onLoadEarlier, data.length]);

  /** 内容尺寸变化后，若累积了 prependHeight 则恢复滚动位置 */
  const handleContentSizeChange = useCallback(() => {
    if (
      prependHeightRef.current > 0 &&
      listRef.current
    ) {
      try {
        listRef.current.scrollToOffset({
          offset: prependHeightRef.current,
          animated: false,
        });
      } catch {
        /* noop */
      }
      prependHeightRef.current = 0;
    }
  }, []);

  // 数据长度变化时累加新插入的项高度（仅 prepend 方向，即 loadEarlier）
  if (
    data.length > prevLenRef.current &&
    loadingMore === false
  ) {
    const added = data.length - prevLenRef.current;
    for (let i = 0; i < added; i++) {
      const it = data[i];
      if (it.type === 'day') prependHeightRef.current += ITEM_HEADER;
      else
        prependHeightRef.current += estimateBubbleHeight(
          it.msg.content,
          !!it.msg.audioUrl,
        );
    }
    prevLenRef.current = data.length;
  } else if (data.length < prevLenRef.current) {
    prevLenRef.current = data.length;
  }

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === 'day') {
        return <DateSeparator date={item.date} />;
      }
      return (
        <MessageBubble
          message={item.msg}
          childAvatar={childAvatar}
          aiAvatar={aiAvatar}
          sessionId={sessionId}
        />
      );
    },
    [childAvatar, aiAvatar, sessionId],
  );

  const ListHeader = useCallback(() => {
    if (loading) {
      return (
        <View style={detailStyles.loadMoreTop}>
          <ActivityIndicator color="#007AFF" size="small" />
        </View>
      );
    }
    if (loadingMore) {
      return (
        <View style={detailStyles.loadMoreTop}>
          <ActivityIndicator color="#007AFF" size="small" />
          <Text style={detailStyles.loadMoreTopText}>  加载中...</Text>
        </View>
      );
    }
    if (hasMore) {
      return (
        <TouchableOpacity
          style={detailStyles.loadMoreTop}
          onPress={handleLoadEarlier}
          activeOpacity={0.6}
        >
          <Text style={detailStyles.loadMoreTopText}>↑ 加载更早消息</Text>
        </TouchableOpacity>
      );
    }
    return (
      <View style={detailStyles.loadMoreTop}>
        <Text style={detailStyles.loadMoreEndText}>已加载全部消息</Text>
      </View>
    );
  }, [loading, loadingMore, hasMore, handleLoadEarlier]);

  const handleScroll = useCallback(
    (e: any) => {
      if (!onScrollAwayFromBottom) return;
      const { contentOffset, contentSize, layoutMeasurement } =
        e.nativeEvent;
      const distanceFromBottom =
        contentSize.height - layoutMeasurement.height - contentOffset.y;
      onScrollAwayFromBottom(distanceFromBottom > 80);
    },
    [onScrollAwayFromBottom],
  );

  // 滚到底部触发器（外部递增时执行）
  React.useEffect(() => {
    if (scrollToBottomTrigger && scrollToBottomTrigger > 0 && listRef.current) {
      try {
        listRef.current.scrollToOffset({
          offset: 1e9,
          animated: true,
        });
      } catch {
        /* noop */
      }
    }
  }, [scrollToBottomTrigger]);

  if (messages.length === 0 && !loading) {
    return (
      <View style={detailStyles.emptyState}>
        <Text style={detailStyles.emptyEmoji}>💬</Text>
        <Text style={detailStyles.emptyTitle}>还没有对话</Text>
        <Text style={detailStyles.emptyDesc}>
          和小玩偶开始今天的第一次聊天吧！
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      ref={listRef}
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      getItemLayout={getItemLayout}
      ListHeaderComponent={ListHeader}
      contentContainerStyle={detailStyles.list}
      onScroll={handleScroll}
      scrollEventThrottle={32}
      onContentSizeChange={handleContentSizeChange}
      removeClippedSubviews={Platform.OS !== 'web'}
      initialNumToRender={20}
      maxToRenderPerBatch={10}
      windowSize={9}
    />
  );
});
