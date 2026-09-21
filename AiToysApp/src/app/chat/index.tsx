/**
 * AI 对话列表页
 *
 * 路由：/chat  （由 app/(tabs)/chat 与 app/chat/index 转发）
 *
 * 区块：
 *  1. 顶部导航（标题"聊天故事" / 📅 日期筛选）
 *  2. 统计概览三卡片（今日 / 本周 / 总计）
 *  3. 已选筛选条（仅在设置了日期时显示，可清除）
 *  4. 会话列表 FlatList
 *     - 加载中 → 骨架
 *     - 空 → ScenarioEmpty
 *     - 错误 → 重试按钮
 *     - 数据 → SessionCard 列表
 *     - 到底 → 加载更多
 *  5. 日期筛选 Modal（今天 / 昨天 / 上周 / 全部 / 自定义）
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  SectionList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Pressable,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { useTheme } from '@/hooks/useTheme';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { listStyles, sectionHeaderStyles } from './styles';
import { useSessionList } from './hooks/useSessionList';
import { useSessionStats } from './hooks/useSessionStats';
import { SessionCard } from './components/sessionCard';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList, SkeletonCard } from '@/components/common/skeleton';
import { chatApi, type ChatSession } from './api';
import { formatYmd } from './utils';

// ===== 日期筛选 preset =====
type Preset = 'today' | 'yesterday' | 'lastWeek' | 'all';

interface FilterOption {
  key: Preset;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'today', label: '今天' },
  { key: 'yesterday', label: '昨天' },
  { key: 'lastWeek', label: '上周' },
  { key: 'all', label: '全部' },
];

function getPresetDate(preset: Preset): string | null {
  if (preset === 'all') return null;
  const d = new Date();
  if (preset === 'today') {
    return formatYmd(d.toISOString());
  }
  if (preset === 'yesterday') {
    d.setDate(d.getDate() - 1);
    return formatYmd(d.toISOString());
  }
  if (preset === 'lastWeek') {
    // 上周的"周一"
    const day = d.getDay();
    const diffToThisMonday = day === 0 ? -6 : 1 - day;
    const lastMonday = new Date(d);
    lastMonday.setDate(d.getDate() + diffToThisMonday - 7);
    return formatYmd(lastMonday.toISOString());
  }
  return null;
}

// ===== 对话预览组件（最新一条 user + assistant 气泡） =====
function LatestConversationBubble({
  userText,
  assistantText,
  onPress,
}: {
  userText?: string;
  assistantText?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={listStyles.previewCard}
    >
      {!!userText && (
        <View style={[listStyles.bubbleRow, listStyles.bubbleRowLeft]}>
          <Text style={listStyles.bubbleAvatar}>👶</Text>
          <View style={[listStyles.bubble, listStyles.bubbleUser]}>
            <Text style={listStyles.bubbleUserText} numberOfLines={2}>
              {userText}
            </Text>
          </View>
        </View>
      )}
      {!!assistantText && (
        <View style={[listStyles.bubbleRow, listStyles.bubbleRowRight]}>
          <View style={[listStyles.bubble, listStyles.bubbleAssistant]}>
            <Text style={listStyles.bubbleAssistantText} numberOfLines={2}>
              {assistantText}
            </Text>
          </View>
          <Text style={listStyles.bubbleAvatar}>🤖</Text>
        </View>
      )}
      <View style={listStyles.previewFooter}>
        <Text style={listStyles.previewLink}>查看完整对话 ›</Text>
      </View>
    </Pressable>
  );
}

// ===== 列表空态（loading / error / empty 共用样式入口） =====
export default function ChatListScreen() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const {
    list,
    loading,
    loadingMore,
    refreshing,
    error,
    hasMore,
    loadMore,
    refresh,
    selectedDate,
    setDate,
    updateSession,
  } = useSessionList(childId);

  const { stats } = useSessionStats(childId);

  // ===== 加载最新一条对话预览（最近一个会话的最后 user + assistant） =====
  const [previewMessages, setPreviewMessages] = useState<{
    user?: string;
    assistant?: string;
  }>({});

  const loadPreview = useCallback(async () => {
    if (list.length === 0) {
      setPreviewMessages({});
      return;
    }
    const latest = list[0];
    try {
      const data = await chatApi.getSessionDetail({
        sessionId: latest.id,
        childId: childId ?? '',
        page: 1,
        size: 20,
      });
      const msgs = data.messages ?? [];
      const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
      const lastAssistant = [...msgs].reverse().find(
        (m) => m.role === 'assistant',
      );
      setPreviewMessages({
        user: lastUser?.content,
        assistant: lastAssistant?.content,
      });
    } catch {
      setPreviewMessages({});
    }
  }, [list, childId]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  // ===== 加载每个会话的"最新消息预览" + "是否含音频" + "是否有珍藏"（用于任务规范 #3、#4） =====
  const [sessionMeta, setSessionMeta] = useState<
    Record<
      string,
      { preview?: string; hasAudio?: boolean; hasFavorites?: boolean }
    >
  >({});

  const loadSessionMeta = useCallback(async () => {
    if (!childId || list.length === 0) {
      setSessionMeta({});
      return;
    }
    // 仅取视图所需：本页前 20 条
    const targets = list.slice(0, 20);
    const results: Record<
      string,
      { preview?: string; hasAudio?: boolean; hasFavorites?: boolean }
    > = {};
    for (const s of targets) {
      try {
        const data = await chatApi.getSessionDetail({
          sessionId: s.id,
          childId: childId ?? '',
          page: 1,
          size: 20,
        });
        const msgs = data.messages ?? [];
        const last = msgs[msgs.length - 1];
        results[s.id] = {
          preview: last?.content,
          hasAudio: msgs.some(
            (m) => !!m.audioUrl && m.audioUrl.length > 0,
          ),
          hasFavorites: msgs.some((m) => {
            const fav = useFavoriteQuoteStore.getState();
            return fav.isMarked(childId, m.id);
          }),
        };
      } catch {
        // 失败仍保留卡片，只是不显示预览/音频
      }
    }
    setSessionMeta(results);
  }, [list, childId]);

  useEffect(() => {
    void loadSessionMeta();
  }, [loadSessionMeta]);

  // ===== 按日期分组（任务规范 #2：今天 / 昨天 / 更早） =====
  type SessionSection = {
    title: string;
    key: 'today' | 'yesterday' | 'earlier';
    data: ChatSession[];
  };

  const sections = useMemo<SessionSection[]>(() => {
    if (list.length === 0) return [];
    const today: ChatSession[] = [];
    const yesterday: ChatSession[] = [];
    const earlier: ChatSession[] = [];
    const now = new Date();
    const todayYmd = formatYmd(now.toISOString());
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yestYmd = formatYmd(yest.toISOString());
    for (const s of list) {
      const sessionYmd = formatYmd(s.createdAt);
      if (sessionYmd === todayYmd) today.push(s);
      else if (sessionYmd === yestYmd) yesterday.push(s);
      else earlier.push(s);
    }
    const out: SessionSection[] = [];
    if (today.length > 0) {
      out.push({ title: '今天', key: 'today', data: today });
    }
    if (yesterday.length > 0) {
      out.push({ title: '昨天', key: 'yesterday', data: yesterday });
    }
    if (earlier.length > 0) {
      out.push({ title: '更早', key: 'earlier', data: earlier });
    }
    return out;
  }, [list]);

  const [filterOpen, setFilterOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<Preset>('all');
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);
  const [renameText, setRenameText] = useState('');
  const [renaming, setRenaming] = useState(false);

  // ===== 操作 =====
  const openSession = useCallback(
    (s: ChatSession) => {
      router.push(`/chat/session/${s.id}` as any);
    },
    [router],
  );

  const selectPreset = useCallback(
    (preset: Preset) => {
      setActivePreset(preset);
      const date = getPresetDate(preset);
      setDate(date);
      setFilterOpen(false);
    },
    [setDate],
  );

  const clearDate = useCallback(() => {
    setActivePreset('all');
    setDate(null);
  }, [setDate]);

  const openRename = useCallback((s: ChatSession) => {
    setRenameTarget(s);
    setRenameText(s.title || '');
  }, []);

  const closeRename = useCallback(() => {
    if (renaming) return;
    setRenameTarget(null);
    setRenameText('');
  }, [renaming]);

  const submitRename = useCallback(async () => {
    if (!renameTarget) return;
    const trimmed = renameText.trim();
    if (!trimmed) {
      toast.warning('标题不能为空', '请输入对话名称');
      return;
    }
    if (trimmed.length > 30) {
      toast.warning('标题过长', '最多 30 个字符');
      return;
    }
    setRenaming(true);
    try {
      const finalTitle = await chatApi.renameSession({
        sessionId: renameTarget.id,
        title: trimmed,
      });
      updateSession(renameTarget.id, { title: finalTitle });
      toast.success('重命名成功');
      setRenameTarget(null);
      setRenameText('');
    } catch {
      toast.error('重命名失败', '请稍后再试');
    } finally {
      setRenaming(false);
    }
  }, [renameTarget, renameText, updateSession]);

  const renderItem = useCallback(
    ({ item }: { item: ChatSession }) => {
      const meta = sessionMeta[item.id];
      return (
        <SessionCard
          session={item}
          previewText={meta?.preview}
          hasAudio={meta?.hasAudio}
          hasFavorites={meta?.hasFavorites}
          onPress={() => openSession(item)}
          onLongPress={() => openRename(item)}
        />
      );
    },
    [openSession, openRename, sessionMeta],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: SessionSection }) => (
      <View style={sectionHeaderStyles.container}>
        <Text style={sectionHeaderStyles.title}>
          {section.title}
          <Text style={sectionHeaderStyles.count}>
            {' '}
            {section.data.length} 条
          </Text>
        </Text>
      </View>
    ),
    [],
  );

  const filterLabel = useMemo(() => {
    if (!selectedDate) return '';
    return FILTER_OPTIONS.find(
      (o) => getPresetDate(o.key) === selectedDate,
    )?.label ?? selectedDate;
  }, [selectedDate]);

  // ===== Loading 全屏骨架（首屏且无缓存数据） =====
  if (loading && list.length === 0) {
    return (
      <SafeAreaView style={listStyles.container}>
        <View style={listStyles.header}>
          <TouchableOpacity
            style={listStyles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={listStyles.backBtnText}>‹</Text>
          </TouchableOpacity>
          <View style={listStyles.headerTitleWrap}>
            <Text style={listStyles.headerTitleEmoji}>📻</Text>
            <Text style={listStyles.headerTitle}>聊天故事</Text>
          </View>
          <View style={listStyles.filterBtn}>
            <Text style={listStyles.filterBtnIcon}>📅</Text>
          </View>
        </View>
        <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          <SkeletonCard rows={1} count={1} />
        </View>
        <View style={{ padding: 16 }}>
          <SkeletonList rows={4} rowHeight={84} />
        </View>
      </SafeAreaView>
    );
  }

  // ===== 错误且无任何缓存数据 =====
  if (error && list.length === 0) {
    return (
      <SafeAreaView style={listStyles.container}>
        <View style={listStyles.header}>
          <TouchableOpacity
            style={listStyles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={listStyles.backBtnText}>‹</Text>
          </TouchableOpacity>
          <View style={listStyles.headerTitleWrap}>
            <Text style={listStyles.headerTitleEmoji}>📻</Text>
            <Text style={listStyles.headerTitle}>聊天故事</Text>
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontSize: 56 }}>😢</Text>
          <Text style={{ fontSize: 18, fontWeight: '700', marginTop: 12 }}>
            加载失败
          </Text>
          <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 6 }}>
            请检查网络后重试
          </Text>
          <TouchableOpacity
            style={{ marginTop: 16, backgroundColor: '#FF85A2', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 }}
            onPress={refresh}
            activeOpacity={0.8}
          >
            <Text style={{ color: '#fff', fontWeight: '600' }}>重新加载</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ===== 空数据 =====
  const childName = currentChild?.name || '孩子';
  const empty = (
    <ScenarioEmpty
      icon="🌱"
      title={`${childName} 今天还在和小智交朋友`}
      description="多聊聊天，有趣对话会出现在这里 ✨"
      actionText="🎤 去和小智说话"
      onAction={() => router.push('/chat/session/new' as any)}
    />
  );

  return (
    <SafeAreaView style={listStyles.container}>
      <View style={listStyles.header}>
        <TouchableOpacity
          style={listStyles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={10}
        >
          <Text style={listStyles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <View style={listStyles.headerTitleWrap}>
          <Text style={listStyles.headerTitleEmoji}>📻</Text>
          <Text style={listStyles.headerTitle}>聊天故事</Text>
        </View>
        <TouchableOpacity
          style={[
            listStyles.filterBtn,
            !!selectedDate && listStyles.filterBtnActive,
          ]}
          onPress={() => setFilterOpen(true)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              listStyles.filterBtnIcon,
              !!selectedDate && listStyles.filterBtnActiveText,
            ]}
          >
            📅
          </Text>
        </TouchableOpacity>
      </View>

      {/* 顶部情感化文案（替代三卡统计） */}
      <View style={listStyles.warmHeader}>
        <Text style={listStyles.warmHeaderText}>
          {list.length === 0
            ? '🌱 还没有对话，今天开始记录吧'
            : `今日有 ${stats?.todayCount ?? 0} 次可爱对话 💬`}
        </Text>
      </View>

      {/* 筛选提示条 */}
      {selectedDate ? (
        <View style={listStyles.filterStrip}>
          <Text style={listStyles.filterStripText}>
            已筛选：{filterLabel}
          </Text>
          <TouchableOpacity onPress={clearDate} activeOpacity={0.7}>
            <Text style={listStyles.filterClear}>清除筛选</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* 会话列表（按日期分组） */}
      <SectionList<ChatSession, SessionSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          list.length > 0 && (previewMessages.user || previewMessages.assistant) ? (
            <LatestConversationBubble
              userText={previewMessages.user}
              assistantText={previewMessages.assistant}
              onPress={() => list[0] && openSession(list[0])}
            />
          ) : null
        }
        contentContainerStyle={[
          listStyles.listContent,
          list.length === 0 ? { flexGrow: 1 } : null,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
        onEndReachedThreshold={0.4}
        onEndReached={loadMore}
        ListEmptyComponent={empty}
        ListFooterComponent={
          loadingMore ? (
            <Text
              style={{
                textAlign: 'center',
                padding: 16,
                color: '#6B7280',
              }}
            >
              加载更多...
            </Text>
          ) : hasMore ? null : list.length > 0 ? (
            <Text
              style={{
                textAlign: 'center',
                padding: 16,
                color: '#9AA3B2',
                fontSize: 12,
              }}
            >
              没有更多会话了
            </Text>
          ) : null
        }
      />

      {/* 日期筛选 Modal */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(15,23,42,0.45)',
            justifyContent: 'flex-end',
          }}
          onPress={() => setFilterOpen(false)}
        >
          <View
            style={{
              backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 24,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: isDark ? '#333333' : '#E5E7EB',
                marginVertical: 8,
              }}
            />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: isDark ? '#F1F1F1' : '#0F172A',
                paddingVertical: 12,
              }}
            >
              按时间筛选
            </Text>
            {FILTER_OPTIONS.map((opt) => {
              const active = activePreset === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.7}
                  onPress={() => selectPreset(opt.key)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 14,
                    borderTopWidth: 1,
                    borderTopColor: isDark ? '#333333' : '#F3F4F6',
                  }}
                >
                  <Text style={{ fontSize: 15, color: isDark ? '#F1F1F1' : '#0F172A' }}>
                    {opt.label}
                  </Text>
                  {active ? (
                    <Text
                      style={{ fontSize: 18, color: '#FF8A65', fontWeight: '700' }}
                    >
                      ✓
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
            <Text
              style={{
                fontSize: 12,
                color: isDark ? '#A1A1A1' : '#9AA3B2',
                marginTop: 12,
                lineHeight: 18,
              }}
            >
              提示：日期筛选基于会话的创建时间。
            </Text>
          </View>
        </Pressable>
      </Modal>

      {/* 重命名 Modal */}
      <Modal
        visible={!!renameTarget}
        transparent
        animationType="fade"
        onRequestClose={closeRename}
        statusBarTranslucent
      >
        <Pressable style={[renameStyles.mask]} onPress={closeRename}>
          <Pressable style={[renameStyles.sheet]} onPress={(e) => e.stopPropagation()}>
            <Text style={[renameStyles.title, isDark && { color: '#F1F1F1' }]}>重命名对话</Text>
            <TextInput
              style={[renameStyles.input, isDark && { backgroundColor: '#121212', color: '#F1F1F1', borderColor: '#333333' }]}
              value={renameText}
              onChangeText={setRenameText}
              placeholder="为这次对话起个名字"
              placeholderTextColor={isDark ? '#A1A1A1' : '#9AA3B2'}
              maxLength={30}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={submitRename}
              editable={!renaming}
            />
            <View style={renameStyles.counterRow}>
              <Text style={[renameStyles.counter, isDark && { color: '#A1A1A1' }]}>
                {renameText.length}/30
              </Text>
              {!renameTarget?.title && renameText.trim().length === 0 ? (
                <Text style={[renameStyles.hint, isDark && { color: '#A1A1A1' }]}>留空将保持"未命名对话"</Text>
              ) : null}
            </View>
            <View style={renameStyles.actions}>
              <TouchableOpacity
                style={[renameStyles.btn, renameStyles.btnCancel, isDark && { backgroundColor: '#121212' }]}
                onPress={closeRename}
                disabled={renaming}
              >
                <Text style={[renameStyles.btnCancelText, isDark && { color: '#F1F1F1' }]}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  renameStyles.btn,
                  renameStyles.btnConfirm,
                  renaming && renameStyles.btnDisabled,
                ]}
                onPress={submitRename}
                disabled={renaming}
              >
                {renaming ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={renameStyles.btnConfirmText}>保存</Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ===== 内联小样式（避免大块复用） =====

const renameStyles = StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    ...Platform.select({
      web: { boxShadow: '0 10px 40px rgba(0,0,0,0.2)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  counter: {
    fontSize: 11,
    color: '#9AA3B2',
  },
  hint: {
    fontSize: 11,
    color: '#9AA3B2',
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 16,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  btnConfirm: {
    backgroundColor: '#FF8A65',
    marginLeft: 8,
  },
  btnDisabled: { opacity: 0.7 },
  btnCancelText: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '500',
  },
  btnConfirmText: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '600',
  },
});
