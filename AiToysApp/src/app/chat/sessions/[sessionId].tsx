/**
 * 对话详情页
 * 路由：/chat/sessions/[sessionId]
 *
 * 区块：
 *  1. 顶部导航（返回 + 标题 + 语音播放 🔊）
 *  2. 消息流（按 created_at 升序展示，按日期分组时间分隔线）
 *  3. 滚动到底部浮动按钮
 *  4. 底部语音播放控制 + 导出按钮
 *
 * 反向分页：
 *  - 首次加载最近 20 条，scroll 顶部时加载更早
 *  - 用 pageNum 累加；用 ref 锚点 + onScroll 监听是否到达顶
 *
 * 所有 hook 顺序固定
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { messageApi, type ExtendedMessage } from '@/api/aiChat';

// 时间格式：今天 HH:mm / 昨天 HH:mm / 更早 YYYY-MM-DD HH:mm
const formatMsgTime = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (sameDay(d, now)) return hm;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return `昨天 ${hm}`;
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm}`;
};

const formatDayLabel = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

const isSameDay = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
};

const PAGE_SIZE = 20;

interface ListItem {
  type: 'day' | 'msg';
  id: string;
  dayLabel?: string;
  message?: ExtendedMessage;
}

function buildList(messages: ExtendedMessage[]): ListItem[] {
  const items: ListItem[] = [];
  let lastDay = '';
  // 倒序遍历（最新在前），但显示顺序要时间升序，所以反转
  const sorted = [...messages].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  for (const m of sorted) {
    if (!isSameDay(m.createdAt, lastDay)) {
      items.push({
        type: 'day',
        id: `day-${m.id}`,
        dayLabel: formatDayLabel(m.createdAt),
      });
      lastDay = m.createdAt;
    }
    items.push({ type: 'msg', id: String(m.id), message: m });
  }
  return items;
}

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const sessionId = String((params as any).sessionId || '');

  // ===== 全部 hook =====
  const [title, setTitle] = useState('对话详情');
  const [allMessages, setAllMessages] = useState<ExtendedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [globalPlaying, setGlobalPlaying] = useState(false);

  const listRef = useRef<FlatList<ListItem> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // ===== 数据加载 =====
  const loadPage = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (!sessionId) return;
      try {
        const data = await messageApi.getSessionDetailPaged(sessionId, {
          page: pageNum,
          size: PAGE_SIZE,
        });
        if (data.session?.title) setTitle(data.session.title);
        setAllMessages((prev) => {
          if (replace) return data.messages;
          // 反向分页：pageNum 越大消息越早，并入头部
          return [...data.messages, ...prev];
        });
        setHasMore(data.messages.length === data.size && data.total > pageNum * data.size);
        setPage(pageNum);
      } catch (e) {
        console.error('[session detail] load error', e);
      }
    },
    [sessionId],
  );

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    loadPage(1, true).finally(() => setLoading(false));
  }, [sessionId, loadPage]);

  // 初始加载完成后滚动到底部
  useEffect(() => {
    if (!loading && allMessages.length > 0) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: false });
      }, 100);
    }
  }, [loading]);

  // ===== 上拉加载更早消息 =====
  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    loadPage(page + 1, false).finally(() => setLoadingMore(false));
  }, [loadingMore, hasMore, page, loadPage]);

  // ===== 列表项 =====
  const listItems = useMemo(() => buildList(allMessages), [allMessages]);

  // ===== 语音播放（Web 端用 HTMLAudioElement；RN 端 placeholder）=====
  const playAudio = useCallback((url: string, id: string) => {
    if (Platform.OS === 'web') {
      try {
        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        audioRef.current.src = url;
        audioRef.current.onended = () => setPlayingId(null);
        audioRef.current.onpause = () => setPlayingId(null);
        audioRef.current.onerror = () => setPlayingId(null);
        audioRef.current.play().catch(() => setPlayingId(null));
        setPlayingId(id);
      } catch {
        setPlayingId(null);
      }
    } else {
      setPlayingId(id);
      setTimeout(() => setPlayingId((cur) => (cur === id ? null : cur)), 3000);
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (Platform.OS === 'web' && audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingId(null);
  }, []);

  const toggleGlobalPlay = useCallback(() => {
    if (globalPlaying) {
      stopAudio();
      setGlobalPlaying(false);
      return;
    }
    // 自动播放全部语音（按消息顺序）
    const audios = allMessages
      .filter((m) => m.audioUrl)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    if (audios.length === 0) {
      // 无语音，仅切状态
      setGlobalPlaying((v) => !v);
      return;
    }
    setGlobalPlaying(true);
    let i = 0;
    const next = () => {
      const m = audios[i];
      if (!m) {
        setGlobalPlaying(false);
        return;
      }
      if (Platform.OS === 'web') {
        if (!audioRef.current) audioRef.current = new Audio();
        audioRef.current.src = m.audioUrl!;
        audioRef.current.onended = () => {
          i++;
          next();
        };
        audioRef.current.onerror = () => {
          i++;
          next();
        };
        audioRef.current.play().catch(() => {
          i++;
          next();
        });
      } else {
        i++;
        setTimeout(next, 1500);
      }
    };
    next();
  }, [globalPlaying, allMessages, stopAudio]);

  // ===== 导出对话 =====
  const exportText = useCallback(() => {
    const lines = allMessages.map(
      (m) =>
        `[${formatMsgTime(m.createdAt)}] ${m.role === 'user' ? '孩子' : 'AI'}：${m.content}`,
    );
    const text = lines.join('\n');
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          // 轻量提示
        })
        .catch(() => {});
    }
  }, [allMessages]);

  // ===== 滚动按钮 =====
  const onScroll = useCallback(
    (e: any) => {
      const y = e.nativeEvent.contentOffset.y;
      const h = e.nativeEvent.contentSize.height;
      const sh = e.nativeEvent.layoutMeasurement.height;
      const nearBottom = h - y - sh < 80;
      setShowScrollBtn(!nearBottom);
      Animated.timing(fadeAnim, {
        toValue: !nearBottom ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    },
    [fadeAnim],
  );

  const scrollToBottom = useCallback(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, []);

  // ===== 渲染 =====
  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'day') {
      return (
        <View style={styles.dayRow}>
          <View style={styles.dayLine} />
          <Text style={styles.dayLabel}>{item.dayLabel}</Text>
          <View style={styles.dayLine} />
        </View>
      );
    }
    const m = item.message!;
    const isUser = m.role === 'user';
    const hasAudio = !!m.audioUrl;
    const isPlaying = playingId === String(m.id);

    return (
      <View
        style={[
          styles.bubbleRow,
          isUser ? styles.bubbleRowRight : styles.bubbleRowLeft,
        ]}
      >
        {!isUser ? (
          <View style={[styles.avatar, styles.avatarAI]}>
            <Text style={styles.avatarText}>🤖</Text>
          </View>
        ) : null}

        <View style={styles.bubbleCol}>
          <View
            style={[
              styles.bubble,
              isUser ? styles.bubbleUser : styles.bubbleAI,
            ]}
          >
            <Text style={isUser ? styles.bubbleTextUser : styles.bubbleTextAI}>
              {m.content}
            </Text>
            {hasAudio ? (
              <TouchableOpacity
                style={styles.audioRow}
                onPress={() => (isPlaying ? stopAudio() : playAudio(m.audioUrl!, String(m.id)))}
                activeOpacity={0.7}
              >
                <Text style={[styles.audioBtn, isUser && styles.audioBtnUser]}>
                  {isPlaying ? '⏸' : '▶'}
                </Text>
                <View style={[styles.audioBar, isUser && styles.audioBarUser]}>
                  <View
                    style={[
                      styles.audioBarFill,
                      isUser && styles.audioBarFillUser,
                      isPlaying && styles.audioBarFillPlaying,
                    ]}
                  />
                </View>
                <Text style={[styles.audioDuration, isUser && styles.audioDurationUser]}>
                  {m.audioDuration ? `${Math.round(m.audioDuration)}″` : '语音'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Text
            style={[
              styles.timeText,
              isUser ? styles.timeTextRight : styles.timeTextLeft,
            ]}
          >
            {formatMsgTime(m.createdAt)}
          </Text>
        </View>

        {isUser ? (
          <View style={[styles.avatar, styles.avatarUser]}>
            <Text style={styles.avatarText}>🧒</Text>
          </View>
        ) : null}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.fullCenter}>
        <ActivityIndicator color="#007AFF" size="large" />
        <Text style={styles.loadingText}>加载对话中...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title || '对话详情'}
        </Text>
        <TouchableOpacity
          onPress={toggleGlobalPlay}
          hitSlop={10}
          style={styles.playBtn}
        >
          <Text style={styles.playIcon}>{globalPlaying ? '⏸' : '🔊'}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={listItems}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator style={{ padding: 16 }} color="#007AFF" />
          ) : null
        }
        ListHeaderComponent={
          hasMore ? (
            <View style={styles.loadMoreTop}>
              <TouchableOpacity onPress={handleLoadMore}>
                <Text style={styles.loadMoreTopText}>↑ 加载更早消息</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      {/* 滚动到底部按钮 */}
      {showScrollBtn ? (
        <Animated.View
          style={[styles.scrollBtnWrap, { opacity: fadeAnim }]}
          pointerEvents="box-none"
        >
          <TouchableOpacity style={styles.scrollBtn} onPress={scrollToBottom}>
            <Text style={styles.scrollBtnIcon}>⬇</Text>
          </TouchableOpacity>
        </Animated.View>
      ) : null}

      {/* 底部操作栏 */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerBtn}
          onPress={toggleGlobalPlay}
        >
          <Text style={styles.footerBtnText}>
            {globalPlaying ? '⏸ 暂停' : '▶ 播放语音'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.footerBtn, styles.footerExport]}
          onPress={exportText}
        >
          <Text style={[styles.footerBtnText, styles.footerExportText]}>
            📤 导出
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },

  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F7',
  },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backArrow: { fontSize: 28, color: '#0F172A', lineHeight: 28 },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { fontSize: 18 },

  list: { padding: 16, paddingBottom: 80 },

  // ===== 时间分隔 =====
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  dayLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dayLabel: {
    fontSize: 12,
    color: '#9AA3B2',
    paddingHorizontal: 12,
  },

  // ===== 气泡 =====
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: 14,
    alignItems: 'flex-end',
  },
  bubbleRowLeft: { justifyContent: 'flex-start' },
  bubbleRowRight: { justifyContent: 'flex-end' },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarAI: { backgroundColor: '#FFE5D0', marginRight: 8 },
  avatarUser: { backgroundColor: '#D8E8FF', marginLeft: 8 },
  avatarText: { fontSize: 18 },

  bubbleCol: { maxWidth: '72%' },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleAI: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bubbleUser: {
    backgroundColor: '#007AFF',
    borderTopRightRadius: 4,
  },
  bubbleTextAI: { fontSize: 15, color: '#0F172A', lineHeight: 22 },
  bubbleTextUser: { fontSize: 15, color: '#fff', lineHeight: 22 },

  timeText: {
    fontSize: 11,
    color: '#9AA3B2',
    marginTop: 4,
  },
  timeTextLeft: { marginLeft: 8 },
  timeTextRight: { textAlign: 'right', marginRight: 8 },

  // ===== 语音条 =====
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    minWidth: 140,
  },
  audioBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F2FF',
    textAlign: 'center',
    lineHeight: 28,
    marginRight: 8,
    color: '#007AFF',
  },
  audioBtnUser: {
    backgroundColor: '#fff',
    color: '#007AFF',
  },
  audioBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginRight: 6,
    overflow: 'hidden',
  },
  audioBarUser: { backgroundColor: 'rgba(255,255,255,0.35)' },
  audioBarFill: {
    width: '40%',
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  audioBarFillUser: { backgroundColor: '#fff' },
  audioBarFillPlaying: { width: '100%' },
  audioDuration: {
    fontSize: 11,
    color: '#6B7280',
    minWidth: 30,
  },
  audioDurationUser: { color: 'rgba(255,255,255,0.85)' },

  loadMoreTop: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  loadMoreTopText: { color: '#007AFF', fontSize: 13, fontWeight: '500' },

  scrollBtnWrap: {
    position: 'absolute',
    right: 16,
    bottom: 90,
  },
  scrollBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
      },
    }),
  },
  scrollBtnIcon: { fontSize: 22, color: '#0F172A' },

  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E8F2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  footerExport: { backgroundColor: '#F3F4F6' },
  footerBtnText: { color: '#007AFF', fontWeight: '600', fontSize: 14 },
  footerExportText: { color: '#0F172A' },
});