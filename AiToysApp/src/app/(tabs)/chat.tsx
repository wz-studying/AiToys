/**
 * AI 对话 Tab - 会话列表页
 *
 * 入口：/(tabs)/chat
 * 功能：
 *  - 列出当前账号下所有儿童与 AI 玩偶的会话（chat_session）
 *  - 顶部"+"按钮新建会话（按儿童发起新会话）
 *  - 会话卡片展示：儿童头像/名称 + 最后一条消息预览 + 最后活跃时间 + 未读红点
 *  - 点击进入对话详情 /chat/[id]
 *  - 长按弹出操作菜单（清空历史 / 删除会话）
 *  - 支持按儿童筛选 + 关键字搜索
 *  - 下拉刷新
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native';
import {
  useChildStore,
  useAuthStore,
  alert,
} from '@/store';
import { sessionApi } from '@/api';
import type { ChildListItem } from '@/api/child';
import type { ChatConversation } from '@/types';

interface ConversationGroup {
  child: ChildListItem;
  conversations: ChatConversation[];
}

type FilterItem =
  | { id: number; childName: string; isAll: false }
  | { id: 'all'; childName: string; isAll: true };

const FILTER_ALL: FilterItem = { id: 'all', childName: '全部', isAll: true };

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const diff = Date.now() - t;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 7 * 86_400_000) {
    const d = new Date(t);
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    return `周${weekdays[d.getDay()]}`;
  }
  const d = new Date(t);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function ChatListTab() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { children, currentChild, fetchChildren } = useChildStore();

  const [allConversations, setAllConversations] = useState<ChatConversation[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filterChildId, setFilterChildId] = useState<number | 'all'>('all');
  const [keyword, setKeyword] = useState('');

  // 进入页面：拉取所有儿童
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  const loadAll = useCallback(async () => {
    if (children.length === 0) return;
    setLoading(true);
    try {
      const results = await Promise.all(
        children.map(async (c) => {
          try {
            const list = await sessionApi.getChildSessions(String(c.id));
            // 用 children 列表里的名字补全 childName
            return list.map((conv) => ({
              ...conv,
              childName: conv.childName || c.childName,
            }));
          } catch {
            return [] as ChatConversation[];
          }
        }),
      );
      setAllConversations(results.flat());
    } finally {
      setLoading(false);
    }
  }, [children]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  // 默认筛选为当前选中儿童
  useEffect(() => {
    if (currentChild && filterChildId === 'all') {
      // 不强制覆盖，仅在首次无选择时设置
    }
  }, [currentChild, filterChildId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchChildren(), loadAll()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleNewChat = () => {
    if (children.length === 0) {
      alert.show('提示', '请先在儿童管理中添加儿童档案');
      return;
    }
    // 默认跳转到当前选中儿童的新会话（路由 /chat/new?childId=xxx）
    const cid = currentChild?.id ?? children[0].id;
    router.push({ pathname: '/chat/new', params: { childId: cid } });
  };

  const handlePressItem = (item: ChatConversation) => {
    router.push({
      pathname: '/chat/[id]',
      params: { id: item.id, childId: item.childId },
    });
  };

  const handleLongPressItem = (item: ChatConversation) => {
    const title = item.title || item.deviceName || item.childName;
    Alert.alert(
      `会话操作`,
      `与「${title}」的对话`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '进入对话',
          onPress: () => handlePressItem(item),
        },
        {
          text: '清空聊天记录',
          onPress: async () => {
            try {
              await sessionApi.endSession(item.id);
              alert.show('成功', '聊天记录已清空');
              loadAll();
            } catch {
              alert.show('失败', '清空失败，请稍后再试');
            }
          },
        },
        {
          text: '删除会话',
          style: 'destructive',
          onPress: async () => {
            const confirmed = await new Promise<boolean>((resolve) => {
              Alert.alert(
                '确认删除',
                `确定要删除「${title}」整个会话吗？此操作不可恢复，所有消息将永久删除。`,
                [
                  { text: '取消', style: 'cancel', onPress: () => resolve(false) },
                  { text: '删除', style: 'destructive', onPress: () => resolve(true) },
                ],
              );
            });
            if (!confirmed) return;
            try {
              await sessionApi.deleteSession(item.id);
              alert.show('成功', '会话已删除');
              loadAll();
            } catch {
              alert.show('失败', '删除失败，请稍后再试');
            }
          },
        },
      ],
    );
  };

  const findChild = (id: string): ChildListItem | undefined => {
    return children.find((c) => String(c.id) === id);
  };

  // 按儿童聚合
  const grouped = useMemo<ConversationGroup[]>(() => {
    const groups = new Map<string, ChatConversation[]>();
    allConversations.forEach((c) => {
      const key = String(c.childId);
      const arr = groups.get(key) ?? [];
      arr.push(c);
      groups.set(key, arr);
    });
    const arr: ConversationGroup[] = [];
    groups.forEach((convs, childIdStr) => {
      const child = findChild(childIdStr);
      if (!child) return;
      // 按 lastMessageAt 倒序
      convs.sort((a, b) => {
        const ta = a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0;
        const tb = b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0;
        return tb - ta;
      });
      arr.push({ child, conversations: convs });
    });
    arr.sort((a, b) => {
      const ta = a.conversations[0]?.lastMessageAt
        ? Date.parse(a.conversations[0].lastMessageAt)
        : 0;
      const tb = b.conversations[0]?.lastMessageAt
        ? Date.parse(b.conversations[0].lastMessageAt)
        : 0;
      return tb - ta;
    });
    return arr;
  }, [allConversations, children]);

  const filteredGroups = useMemo(() => {
    let g = grouped;
    if (filterChildId !== 'all') {
      g = g.filter((x) => x.child.id === filterChildId);
    }
    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      g = g
        .map((x) => ({
          ...x,
          conversations: x.conversations.filter((c) =>
            (c.lastMessage || '').toLowerCase().includes(kw),
          ),
        }))
        .filter((x) => x.conversations.length > 0);
    }
    return g;
  }, [grouped, filterChildId, keyword]);

  const totalUnread = allConversations.reduce(
    (acc, c) => acc + (c.unreadCount || 0),
    0,
  );

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emoji}>💬</Text>
        <Text style={styles.emptyText}>还没有任何对话</Text>
        <Text style={styles.hint}>
          点击右上角"+ 新对话"开始第一次 AI 陪伴
        </Text>
      </View>
    );
  };

  const renderConversationItem = (
    conv: ChatConversation,
    child: ChildListItem,
  ) => {
    const lastMsg = conv.lastMessage || '（暂无消息）';
    const lastTime = formatRelativeTime(conv.lastMessageAt);
    const unread = conv.unreadCount || 0;
    const genderEmoji = child.gender === 1 ? '👦' : child.gender === 2 ? '👧' : '🧒';
    // 标题优先用会话 title，其次用设备名，最后用儿童名
    const displayTitle = conv.title || conv.deviceName || child.childName;

    return (
      <TouchableOpacity
        key={conv.id}
        style={styles.convRow}
        activeOpacity={0.7}
        onPress={() => handlePressItem(conv)}
        onLongPress={() => handleLongPressItem(conv)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{genderEmoji}</Text>
        </View>
        <View style={styles.convInfo}>
          <View style={styles.convNameRow}>
            <Text style={styles.convName} numberOfLines={1}>
              {displayTitle}
            </Text>
            {lastTime ? (
              <Text style={styles.convTime}>{lastTime}</Text>
            ) : null}
          </View>
          {conv.modelName ? (
            <Text style={styles.convModelTag}>🤖 {conv.modelName}</Text>
          ) : null}
          {conv.deviceName && conv.deviceName !== child.childName ? (
            <Text style={styles.convDeviceTag}>📱 {conv.deviceName}</Text>
          ) : null}
          <View style={styles.convPreviewRow}>
            <Text
              style={[
                styles.convPreview,
                unread > 0 && styles.convPreviewUnread,
              ]}
              numberOfLines={1}
            >
              {lastMsg}
            </Text>
            {unread > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>对话</Text>
          {totalUnread > 0 ? (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>
                {totalUnread > 99 ? '99+' : totalUnread}
              </Text>
            </View>
          ) : null}
        </View>
        <TouchableOpacity style={styles.headerBtn} onPress={handleNewChat}>
          <Text style={styles.headerBtnText}>+ 新对话</Text>
        </TouchableOpacity>
      </View>

      {/* 搜索框 */}
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索消息内容…"
          placeholderTextColor="#999"
          value={keyword}
          onChangeText={setKeyword}
          returnKeyType="search"
        />
        {keyword ? (
          <TouchableOpacity onPress={() => setKeyword('')}>
            <Text style={styles.searchClear}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 儿童筛选 */}
      {children.length > 0 ? (
        <FlatList
          data={[
            FILTER_ALL,
            ...children.map<FilterItem>((c) => ({
              id: c.id,
              childName: c.childName,
              isAll: false,
            })),
          ]}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) =>
            typeof item.id === 'string' ? item.id : String(item.id)
          }
          style={styles.filterRow}
          contentContainerStyle={styles.filterRowContent}
          renderItem={({ item }) => {
            const isAll = item.isAll;
            const isActive = isAll
              ? filterChildId === 'all'
              : filterChildId === item.id;
            return (
              <TouchableOpacity
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setFilterChildId(isAll ? 'all' : item.id)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {item.childName}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      ) : null}

      <FlatList
        data={filteredGroups}
        keyExtractor={(g) => String(g.child.id)}
        renderItem={({ item: group }) => (
          <View style={styles.groupBlock}>
            <View style={styles.groupHeader}>
              <Text style={styles.groupHeaderText}>
                {group.child.childName} · {group.conversations.length} 个会话
              </Text>
            </View>
            {group.conversations.map((c) => renderConversationItem(c, group.child))}
          </View>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      {!user ? null : (
        <TouchableOpacity
          style={styles.fab}
          onPress={handleNewChat}
          activeOpacity={0.85}
        >
          <Text style={styles.fabIcon}>💬</Text>
          <Text style={styles.fabText}>新对话</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: '#fff',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#222',
  },
  headerBadge: {
    marginLeft: 8,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  headerBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E6F4FE',
  },
  headerBtnText: {
    color: '#007AFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginTop: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    height: 38,
    borderWidth: 1,
    borderColor: '#EEE',
  },
  searchIcon: {
    fontSize: 14,
    color: '#999',
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    padding: 0,
  },
  searchClear: {
    fontSize: 14,
    color: '#999',
    paddingHorizontal: 6,
  },
  filterRow: {
    marginTop: 8,
    maxHeight: 44,
  },
  filterRowContent: {
    paddingHorizontal: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#EEE',
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 13,
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
    fontWeight: '500',
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 80,
    flexGrow: 1,
  },
  groupBlock: {
    marginBottom: 14,
  },
  groupHeader: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  groupHeaderText: {
    fontSize: 11,
    color: '#999',
    fontWeight: '500',
  },
  convRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  avatar: {
    width: 44,
    height: 44,
    backgroundColor: '#F0F8FF',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 22,
  },
  convInfo: {
    flex: 1,
  },
  convNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  convName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    flexShrink: 1,
  },
  convTime: {
    fontSize: 11,
    color: '#999',
    marginLeft: 8,
  },
  convModelTag: {
    fontSize: 10,
    color: '#007AFF',
    marginTop: 1,
    marginBottom: 1,
  },
  convDeviceTag: {
    fontSize: 10,
    color: '#666',
    marginTop: 1,
    marginBottom: 1,
  },
  convPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  convPreview: {
    fontSize: 13,
    color: '#999',
    flexShrink: 1,
    marginRight: 8,
  },
  convPreviewUnread: {
    color: '#333',
    fontWeight: '500',
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 6,
    borderRadius: 9,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  fabIcon: {
    fontSize: 16,
    marginRight: 6,
    color: '#fff',
  },
  fabText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});