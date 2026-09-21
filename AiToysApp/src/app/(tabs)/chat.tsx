/**
 * 陪伴 Tab — 整合三个子 Tab
 *
 * 子 Tab：
 *  1. 💬 对话 — SessionList（会话列表）
 *  2. 💭 情绪 — EmotionHistory 列表（本周情绪趋势）
 *  3. ❤️ 收藏 — FavoriteQuotes（童言无忌收藏）
 *
 * 顶部：「本周陪伴关键词」横滑栏（静态占位）
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChildStore } from '@/store';
import { useSessionList } from '@/app/chat/hooks/useSessionList';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { useEmotion } from '@/app/habit/hooks/useEmotion';
import { EMOTION_META, type EmotionType } from '@/app/habit/components/emotionMeta';
import { palette, spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { useTheme } from '@/hooks/useTheme';

// ============ 子 Tab 定义 ============

type TabKey = 'chat' | 'emotion' | 'favorites';

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: 'chat',     label: '对话',      emoji: '💬' },
  { key: 'emotion',  label: '情绪',      emoji: '💭' },
  { key: 'favorites',label: '童言收藏',  emoji: '❤️' },
];

// ============ 静态关键词数据（Phase 3 改为 AI 生成）===========

const KEYWORDS = [
  '勇敢', '好奇', '温暖', '开心', '专注',
  '善良', '自信', '耐心', '创意', '乐观',
];

// ============ 子 Tab：对话列表 ============

function ChatTabContent() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { list, refreshing, refresh } = useSessionList(childId);
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const [refreshingLocal, setRefreshingLocal] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshingLocal(true);
    await refresh();
    setRefreshingLocal(false);
  }, [refresh]);

  if (list.length === 0) {
    return (
      <View style={localStyles.empty}>
        <Text style={localStyles.emptyEmoji}>💬</Text>
        <Text style={[localStyles.emptyText, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>还没有和小智说过话</Text>
        <Text style={[localStyles.emptySub, { color: isDark ? '#9CA3AF' : palette.text.secondary }]}>点击上方开始聊天吧 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={list}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshingLocal} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={isDark ? darkLocalStyles.sessionItem : localStyles.sessionItem}
          activeOpacity={0.8}
          onPress={() => router.push(`/chat/session/${item.id}` as any)}
        >
          <Text style={localStyles.sessionEmoji}>💬</Text>
          <View style={{ flex: 1 }}>
            <Text style={[localStyles.sessionTitle, { color: isDark ? '#F5F5F5' : palette.text.primary }]} numberOfLines={1}>
              {item.title || '与小智的对话'}
            </Text>
            <Text style={[localStyles.sessionMeta, { color: isDark ? '#9CA3AF' : palette.text.secondary }]} numberOfLines={1}>
              {(item as any).lastMessage ?? '点击开始聊天'}
            </Text>
          </View>
          <Text style={[localStyles.sessionArrow, { color: isDark ? '#6B7280' : palette.text.tertiary }]}>›</Text>
        </TouchableOpacity>
      )}
    />
  );
}

// ============ 子 Tab：情绪历史 ============

function EmotionTabContent() {
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { history, loading, refresh } = useEmotion(childId);
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';
  const [refreshingLocal, setRefreshingLocal] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshingLocal(true);
    await refresh();
    setRefreshingLocal(false);
  }, [refresh]);

  function pad2(n: number) { return `${n}`.padStart(2, '0'); }
  function formatTime(iso: string): string {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    } catch { return ''; }
  }

  if (loading && history.length === 0) {
    return <View style={localStyles.empty}><Text style={[localStyles.emptyText, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>加载中…</Text></View>;
  }

  if (history.length === 0) {
    return (
      <View style={localStyles.empty}>
        <Text style={localStyles.emptyEmoji}>💭</Text>
        <Text style={[localStyles.emptyText, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>还没有记录心情</Text>
        <Text style={[localStyles.emptySub, { color: isDark ? '#9CA3AF' : palette.text.secondary }]}>点击去习惯 Tab 记录今天的情绪吧 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={history.slice(0, 20)}
      keyExtractor={(item) => String(item.id ?? item.recordedAt)}
      refreshControl={
        <RefreshControl refreshing={refreshingLocal} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => {
        const meta = EMOTION_META[item.emotionType as EmotionType];
        return (
          <View style={isDark ? darkLocalStyles.emotionItem : localStyles.emotionItem}>
            <Text style={localStyles.emotionItemEmoji}>{meta?.emoji ?? '😐'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[localStyles.emotionItemLabel, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>{meta?.label ?? '未知情绪'}</Text>
              {item.eventText ? (
                <Text style={[localStyles.emotionItemNote, { color: isDark ? '#9CA3AF' : palette.text.secondary }]} numberOfLines={1}>
                  {item.eventText}
                </Text>
              ) : null}
            </View>
            <Text style={[localStyles.emotionItemTime, { color: isDark ? '#6B7280' : palette.text.tertiary }]}>{formatTime(item.recordedAt)}</Text>
          </View>
        );
      }}
    />
  );
}

// ============ 子 Tab：收藏列表 ============

function FavoritesTabContent() {
  const router = useRouter();
  const { hydrate, byChild } = useFavoriteQuoteStore();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  useEffect(() => { hydrate(); }, [hydrate]);

  const quotes = childId ? (byChild[childId] ?? []).slice().sort((a, b) => b.markedAt.localeCompare(a.markedAt)) : [];

  if (quotes.length === 0) {
    return (
      <View style={localStyles.empty}>
        <Text style={localStyles.emptyEmoji}>❤️</Text>
        <Text style={[localStyles.emptyText, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>还没有收藏</Text>
        <Text style={[localStyles.emptySub, { color: isDark ? '#9CA3AF' : palette.text.secondary }]}>在对话中点击 ❤️ 标记有趣的对话 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={quotes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={isDark ? darkLocalStyles.favoriteItem : localStyles.favoriteItem}
          activeOpacity={0.8}
          onPress={() => router.push(`/chat/session/${item.sessionId}` as any)}
        >
          <Text style={localStyles.favoriteEmoji}>❤️</Text>
          <Text style={[isDark ? darkLocalStyles.favoriteContent : localStyles.favoriteContent, { color: isDark ? '#FFB088' : '#7C2D12' }]} numberOfLines={2}>
            "{item.content}"
          </Text>
          <Text style={[localStyles.favoriteArrow, { color: isDark ? '#6B7280' : palette.text.tertiary }]}>›</Text>
        </TouchableOpacity>
      )}
    />
  );
}

// ============ 主组件 ============

export default function ChatTab() {
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.theme.colors.page }]} edges={['top']}>
      {/* 顶部标题 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: isDark ? '#F5F5F5' : palette.text.primary }]}>💬 陪伴</Text>
        <Text style={[styles.subtitle, { color: isDark ? '#9CA3AF' : palette.text.secondary }]}>与小智的温暖时光</Text>
      </View>

      {/* 本周陪伴关键词（静态占位，Phase 3 AI 生成） */}
      <View style={styles.keywordsSection}>
        <Text style={[styles.keywordsLabel, { color: isDark ? '#6B7280' : palette.text.tertiary }]}>📌 本周陪伴关键词</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.keywordsScroll}
        >
          {KEYWORDS.map((kw) => (
            <View key={kw} style={isDark ? darkStyles.keywordChip : styles.keywordChip}>
              <Text style={isDark ? darkStyles.keywordText : styles.keywordText}>{kw}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 子 Tab 切换器 */}
      <View style={isDark ? darkStyles.tabBar : styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            activeOpacity={0.7}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={styles.tabEmoji}>{tab.emoji}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 子 Tab 内容 */}
      <View style={styles.tabContent}>
        {activeTab === 'chat'     && <ChatTabContent />}
        {activeTab === 'emotion'  && <EmotionTabContent />}
        {activeTab === 'favorites'&& <FavoritesTabContent />}
      </View>
    </SafeAreaView>
  );
}

// ============ 样式 ============

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 2,
  },

  // 关键词
  keywordsSection: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  keywordsLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: 8,
  },
  keywordsScroll: {
    gap: 8,
    paddingRight: spacing.md,
  },
  keywordChip: {
    backgroundColor: '#FFF3E0',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
  },
  keywordText: {
    fontSize: fontSize.sm,
    color: '#E65100',
    fontWeight: fontWeight.medium,
  },

  // Tab 栏
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: '#F3F4F6',
    borderRadius: radius.card,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: radius.chip,
    gap: 4,
  },
  tabActive: {
    backgroundColor: palette.bg.card,
    ...shadow.light,
  },
  tabEmoji: { fontSize: 16 },
  tabLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  tabLabelActive: {
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
  },

  tabContent: { flex: 1 },
});

// 深色模式样式
const darkStyles = StyleSheet.create({
  keywordChip: {
    backgroundColor: '#3D2520',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
  },
  keywordText: {
    fontSize: fontSize.sm,
    color: '#FFB088',
    fontWeight: fontWeight.medium,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: '#2A2A2A',
    borderRadius: radius.card,
    padding: 4,
  },
});

// 本地样式（子组件用）
const localStyles = StyleSheet.create({
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  sessionEmoji: { fontSize: 24, marginRight: 12 },
  sessionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  sessionMeta: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  sessionArrow: {
    fontSize: 20,
    color: palette.text.tertiary,
    marginLeft: 8,
  },
  emotionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  emotionItemEmoji: { fontSize: 28, marginRight: 12 },
  emotionItemLabel: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  emotionItemNote: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  emotionItemTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginLeft: 8,
  },
  favoriteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  favoriteEmoji: { fontSize: 18, marginRight: 10 },
  favoriteContent: {
    flex: 1,
    fontSize: fontSize.base,
    color: '#7C2D12',
    lineHeight: 22,
  },
  favoriteArrow: {
    fontSize: 20,
    color: palette.text.tertiary,
    marginLeft: 8,
    marginTop: 2,
  },
});

// 深色模式本地样式
const darkLocalStyles = StyleSheet.create({
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  emotionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  favoriteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#2A2015',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#4A3520',
  },
  favoriteContent: {
    flex: 1,
    fontSize: fontSize.base,
    color: '#FFB088',
    lineHeight: 22,
  },
});
