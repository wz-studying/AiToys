import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { SkeletonList } from '@/components/common/skeleton';
import type { ExtendedMessage } from '@/api/aiChatApi';
import type { MarkedQuote } from '@/store/useFavoriteQuoteStore';
import { useHomeStyles } from '../styles';

interface Props {
  previewMessages: ExtendedMessage[];
  favoriteQuotes: MarkedQuote[];
  messagesLoading: boolean;
  hasSession: boolean;
  onPressChat: () => void;
  onPressQuote: (sessionId: string) => void;
  onPressAllQuotes: () => void;
}

export function ChatPreviewSection({
  previewMessages,
  favoriteQuotes,
  messagesLoading,
  hasSession,
  onPressChat,
  onPressQuote,
  onPressAllQuotes,
}: Props) {
  const styles = useHomeStyles();
  return (
    <View style={styles.section}>
      <View style={styles.quotesHeader}>
        <Text style={styles.sectionTitle}>❤️ 童言无忌 · 今天小明说了啥？</Text>
        {favoriteQuotes.length > 0 ? (
          <TouchableOpacity onPress={onPressAllQuotes} hitSlop={8}>
            <Text style={styles.quotesMore}>查看全部 {favoriteQuotes.length} 条 ›</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.chatCard}>
        {/* 收藏金句置顶，最多 2 条 */}
        {favoriteQuotes.length > 0 ? (
          <View style={styles.favoritesBox}>
            {favoriteQuotes.slice(0, 2).map((q) => (
              <TouchableOpacity
                key={q.id}
                style={styles.favoriteItem}
                activeOpacity={0.8}
                onPress={() => onPressQuote(q.sessionId)}
              >
                <Text style={styles.favoriteEmoji}>❤️</Text>
                <Text style={styles.favoriteContent} numberOfLines={2}>
                  "{q.content}"
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {messagesLoading && !hasSession ? (
          <SkeletonList rows={2} rowHeight={48} spacing={10} />
        ) : previewMessages.length === 0 && favoriteQuotes.length === 0 ? (
          <View style={styles.chatEmpty}>
            <Text style={styles.chatEmptyEmoji}>🌱</Text>
            <Text style={styles.chatEmptyText}>今天还没和小智说悄悄话</Text>
            <Text style={styles.chatEmptySub}>聊聊天，有趣对话会出现在这里 ✨</Text>
            <TouchableOpacity style={styles.chatEmptyBtn} onPress={onPressChat} activeOpacity={0.8}>
              <Text style={styles.chatEmptyBtnText}>🎤 去和小智说话</Text>
            </TouchableOpacity>
          </View>
        ) : (
          previewMessages.map((m) => {
            const isKid = m.role === 'user';
            return (
              <View
                key={m.id}
                style={[styles.bubbleRow, isKid ? styles.bubbleRowKid : styles.bubbleRowAi]}
              >
                <View style={[styles.bubble, isKid ? styles.bubbleKid : styles.bubbleAi]}>
                  <Text
                    style={[
                      styles.bubbleText,
                      isKid ? styles.bubbleTextKid : styles.bubbleTextAi,
                    ]}
                  >
                    {m.content}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        {previewMessages.length > 0 ? (
          <TouchableOpacity style={styles.viewMoreBtn} onPress={onPressChat} activeOpacity={0.7}>
            <Text style={styles.viewMoreText}>查看完整对话 ›</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
