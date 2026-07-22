/**
 * 对话记录列表页
 * 路由：/chat/sessions
 *
 * 区块：
 *  1. 顶部导航（返回 + 标题 + 日期筛选 📅）
 *  2. 统计概览横幅（今日 / 本周 / 总数）
 *  3. 会话列表卡片
 *  4. 空状态
 *  5. 分页（上一页 / 下一页 / 当前页）
 *
 * 数据：GET /chat/sessions?child_id=&page=&size=&start_date=
 *      失败回退到 /sessions/child/:childId
 *
 * 所有 hook 顺序固定、集中在 return 之前
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  Modal,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { sessionApi, type SessionListItem } from '@/api/aiChat';
import { useChildStore, useDeviceStore, useAuthStore, alert } from '@/store';

const PAGE_SIZE = 20;

// 时间格式：今天 HH:mm / 昨天 HH:mm / 更早 YYYY-MM-DD HH:mm
const formatChatTime = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (sameDay(d, now)) return `今天 ${hm}`;
  if (sameDay(d, yesterday)) return `昨天 ${hm}`;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm}`;
};

export default function ChatSessionsPage() {
  const router = useRouter();
  const { isLoggedIn } = useAuthStore();
  const { currentChild, children, fetchChildren, selectChild } = useChildStore();
  const { fetchDevices } = useDeviceStore();

  // ===== 全部 hook =====
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>({});
  const [stats, setStats] = useState<{ today: number; week: number; total: number }>({
    today: 0,
    week: 0,
    total: 0,
  });

  // ===== 数据加载 =====
  const childId = currentChild?.id;

  useEffect(() => {
    if (isLoggedIn) fetchChildren();
  }, [isLoggedIn, fetchChildren]);

  useEffect(() => {
    if (isLoggedIn) fetchDevices();
  }, [isLoggedIn, fetchDevices]);

  useEffect(() => {
    if (!currentChild && children.length > 0) {
      selectChild(children[0].id);
    }
  }, [currentChild, children, selectChild]);

  // 拉一页
  const fetchPage = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (!childId) return;
      try {
        const data = await sessionApi.getSessionsPaged({
          childId,
          page: pageNum,
          size: PAGE_SIZE,
          startDate: dateRange.start,
        });
        setSessions((prev) => (replace ? data.list : [...prev, ...data.list]));
        setTotal(data.total);
        setPage(data.page);
      } catch (e) {
        console.error('[sessions] fetch page error', e);
      }
    },
    [childId, dateRange.start],
  );

  // 初始化
  useEffect(() => {
    setLoading(true);
    fetchPage(1, true).finally(() => setLoading(false));
  }, [fetchPage]);

  // 计算统计：今日 / 本周 / 总数
  useEffect(() => {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    startOfWeek.setDate(startOfWeek.getDate() + diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const today = sessions.filter((s) => new Date(s.createdAt) >= startOfDay).length;
    const week = sessions.filter((s) => new Date(s.createdAt) >= startOfWeek).length;
    setStats({ today, week, total });
  }, [sessions]);

  // ===== 刷新 =====
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPage(1, true);
    setRefreshing(false);
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    const totalPages = Math.ceil(total / PAGE_SIZE) || 1;
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    await fetchPage(page + 1, false);
    setLoadingMore(false);
  }, [total, page, loadingMore, fetchPage]);

  // ===== 操作 =====
  const openSession = (s: SessionListItem) => {
    router.push(`/chat/sessions/${s.id}` as any);
  };

  // ===== 渲染单卡 =====
  const findDeviceName = (session: SessionListItem): string | undefined => {
    if (session.deviceName) return session.deviceName;
    // session 没带 deviceId 字段，client 端不展示
    return undefined;
  };

  const renderItem = ({ item }: { item: SessionListItem }) => {
    const title = (item.title || '').trim() || '未命名对话';
    const time = formatChatTime(item.createdAt);
    const msgCount = item.messageCount ?? 0;
    const devName = findDeviceName(item);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => openSession(item)}
        activeOpacity={0.85}
      >
        <View style={styles.cardMain}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {title}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaItem}>🕐 {time}</Text>
              <Text style={styles.metaItem}>💬 {msgCount} 条消息</Text>
            </View>
            {devName ? (
              <Text style={styles.deviceLine} numberOfLines={1}>
                🧸 {devName}
              </Text>
            ) : null}
          </View>
          <Text style={styles.cardArrow}>›</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ===== 空态 =====
  const renderEmpty = () => (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>💭</Text>
      <Text style={styles.emptyTitle}>还没有对话记录</Text>
      <Text style={styles.emptyDesc}>
        当孩子和 AI 玩具聊天后{'\n'}对话记录会在这里显示
      </Text>
      <Text style={styles.emptyTip}>快去和孩子一起探索吧！</Text>
    </View>
  );

  // ===== 骨架 =====
  const renderSkeleton = () => (
    <View style={{ padding: 16 }}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={[styles.card, styles.skeletonCard]}>
          <View style={[styles.skeletonLine, { width: '60%' }]} />
          <View style={[styles.skeletonLine, { width: '40%' }]} />
          <View style={[styles.skeletonLine, { width: '80%' }]} />
        </View>
      ))}
    </View>
  );

  // ===== 底部：分页 =====
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const renderFooter = () => {
    if (sessions.length === 0) return null;
    return (
      <View style={styles.pager}>
        <TouchableOpacity
          style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
          disabled={page <= 1}
          onPress={() => fetchPage(page - 1, true)}
        >
          <Text style={styles.pageBtnText}>‹ 上一页</Text>
        </TouchableOpacity>
        <Text style={styles.pageInfo}>
          第 {page} / {totalPages} 页
        </Text>
        <TouchableOpacity
          style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
          disabled={page >= totalPages}
          onPress={() => fetchPage(page + 1, true)}
        >
          <Text style={styles.pageBtnText}>下一页 ›</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI 对话记录</Text>
        <TouchableOpacity onPress={() => setFilterOpen(true)} hitSlop={10}>
          <Text style={styles.filterIcon}>📅</Text>
        </TouchableOpacity>
      </View>

      {/* 统计概览 */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statCardBlue]}>
          <Text style={styles.statEmoji}>📊</Text>
          <Text style={styles.statValue}>{stats.today}</Text>
          <Text style={styles.statLabel}>今日对话</Text>
        </View>
        <View style={[styles.statCard, styles.statCardOrange]}>
          <Text style={styles.statEmoji}>📆</Text>
          <Text style={styles.statValue}>{stats.week}</Text>
          <Text style={styles.statLabel}>本周对话</Text>
        </View>
        <View style={[styles.statCard, styles.statCardGreen]}>
          <Text style={styles.statEmoji}>💬</Text>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>会话总数</Text>
        </View>
      </View>

      {loading && sessions.length === 0 ? (
        renderSkeleton()
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(it) => String(it.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            <>
              {renderFooter()}
              {loadingMore ? (
                <ActivityIndicator style={{ padding: 12 }} color="#007AFF" />
              ) : null}
              {sessions.length > 0 && sessions.length < total ? (
                <TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore}>
                  <Text style={styles.loadMoreText}>加载更多</Text>
                </TouchableOpacity>
              ) : null}
            </>
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 日期筛选弹窗 */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable
          style={styles.modalMask}
          onPress={() => setFilterOpen(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>按日期筛选</Text>
            <Text style={styles.modalHint}>
              支持快速选择本周 / 上周 / 最近 30 天{'\n'}精确日期可手动输入
            </Text>

            <View style={styles.dateRow}>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const now = new Date();
                  const day = now.getDay();
                  const diff = day === 0 ? -6 : 1 - day;
                  const monday = new Date(now);
                  monday.setDate(now.getDate() + diff);
                  const start = monday.toISOString().slice(0, 10);
                  setDateRange({ start });
                  setFilterOpen(false);
                }}
              >
                <Text style={styles.dateChipText}>本周</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const now = new Date();
                  const day = now.getDay();
                  const diff = day === 0 ? -6 : 1 - day;
                  const monday = new Date(now);
                  monday.setDate(now.getDate() + diff - 7);
                  const start = monday.toISOString().slice(0, 10);
                  setDateRange({ start });
                  setFilterOpen(false);
                }}
              >
                <Text style={styles.dateChipText}>上周</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const start = new Date();
                  start.setDate(start.getDate() - 30);
                  setDateRange({
                    start: start.toISOString().slice(0, 10),
                  });
                  setFilterOpen(false);
                }}
              >
                <Text style={styles.dateChipText}>最近 30 天</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                setDateRange({});
                setFilterOpen(false);
              }}
            >
              <Text style={styles.clearBtnText}>清除筛选</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backArrow: { fontSize: 28, color: '#0F172A', lineHeight: 28 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#0F172A' },
  filterIcon: { fontSize: 22 },

  // ===== 统计 =====
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#fff',
    ...Platform.select({
      web: { boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  statCardBlue: { backgroundColor: '#E8F2FF' },
  statCardOrange: { backgroundColor: '#FFF1E0' },
  statCardGreen: { backgroundColor: '#DFF7E0' },
  statEmoji: { fontSize: 22, marginBottom: 4 },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  statLabel: { fontSize: 12, color: '#6B7280', marginTop: 2 },

  // ===== 列表 =====
  list: { padding: 16, paddingBottom: 32 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
      },
    }),
  },
  skeletonCard: { opacity: 0.6, height: 100, justifyContent: 'center' },
  skeletonLine: {
    height: 12,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    marginVertical: 4,
  },

  cardMain: { flexDirection: 'row', alignItems: 'center' },
  cardInfo: { flex: 1, minWidth: 0 },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaItem: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 10,
    marginVertical: 2,
  },
  deviceLine: {
    fontSize: 12,
    color: '#9AA3B2',
    marginTop: 4,
  },
  cardArrow: {
    fontSize: 24,
    color: '#9AA3B2',
    marginLeft: 8,
  },

  // ===== 空态 =====
  empty: { alignItems: 'center', paddingVertical: 80, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 72, marginBottom: 16 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  emptyTip: {
    fontSize: 13,
    color: '#FF9500',
    fontWeight: '500',
  },

  // ===== 分页 =====
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  pageBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { fontSize: 13, color: '#007AFF', fontWeight: '600' },
  pageInfo: { fontSize: 13, color: '#6B7280' },

  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E8F2FF',
  },
  loadMoreText: { color: '#007AFF', fontWeight: '600', fontSize: 13 },

  // ===== 日期弹窗 =====
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  modalHint: {
    fontSize: 12,
    color: '#9AA3B2',
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 16,
  },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap' },
  dateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    marginVertical: 4,
  },
  dateChipText: { fontSize: 14, color: '#0F172A', fontWeight: '500' },
  clearBtn: {
    marginTop: 16,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  clearBtnText: { color: '#FF3B30', fontWeight: '600', fontSize: 14 },
});