
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useChildStore } from '@/store';
import { emotionStore, EMOTION_META, type EmotionTag, type EmotionRecord } from '@/api/emotionApi';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function formatRecordDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yest = new Date(today);
    yest.setDate(yest.getDate() - 1);
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const hh = pad2(d.getHours());
    const mm = pad2(d.getMinutes());
    if (target.getTime() === today.getTime()) return `今天 ${hh}:${mm}`;
    if (target.getTime() === yest.getTime()) return `昨天 ${hh}:${mm}`;
    return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
  } catch {
    return '';
  }
}

interface ItemProps {
  item: EmotionRecord;
  isFirst: boolean;
  isLast: boolean;
}

const HistoryItem = React.memo(function HistoryItem({ item, isFirst, isLast }: ItemProps) {
  const c = useSemanticColors();
  const styles = useStyles();

  const meta = EMOTION_META[item.tag];
  const emoji = meta?.emoji ?? '😐';
  const label = meta?.label ?? '未知';
  const tint = meta?.color ?? c.textTertiary;
  return (
    <View
      style={[
        styles.item,
        isFirst && styles.itemFirst,
        isLast && styles.itemLast,
      ]}
    >
      <View style={[styles.itemEmojiWrap, { backgroundColor: tint + '22' }]}>
        <Text style={styles.itemEmoji}>{emoji}</Text>
      </View>
      <View style={styles.itemBody}>
        <View style={styles.itemTopRow}>
          <Text style={styles.itemLabel}>{label}</Text>
          <Text style={styles.itemDate}>{formatRecordDate(item.recordedAt)}</Text>
        </View>
        {item.note ? (
          <Text style={styles.itemNote}>{item.note}</Text>
        ) : (
          <Text style={styles.itemNoteEmpty}>（没有写文字描述）</Text>
        )}
      </View>
    </View>
  );
});

export default function EmotionHistoryPage() {
  const styles = useStyles();

  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const [records, setRecords] = useState<EmotionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (!childId) {
      setRecords([]);
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    try {
      const list = await emotionStore.getHistory(childId);
      setRecords(list);
    } catch {
      // 读取失败保留当前数据
    } finally {
      if (isRefresh) setRefreshing(false);
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    setLoading(true);
    load(false);
  }, [load]);

  // 从情绪记录页保存返回时，自动刷新一次
  useFocusEffect(
    useCallback(() => {
      if (childId) load(true);
    }, [childId, load])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load(true);
  }, [load]);

  const renderItem = useCallback(
    ({ item, index }: { item: EmotionRecord; index: number }) => (
      <HistoryItem item={item} isFirst={index === 0} isLast={index === records.length - 1} />
    ),
    [records.length],
  );

  // 情绪分布统计（顶部小摘要）
  const summary = useMemo(() => {
    const total = records.length;
    if (total === 0) return null;
    const counts: Record<string, number> = {};
    records.forEach((r) => {
      counts[r.tag] = (counts[r.tag] ?? 0) + 1;
    });
    // 占比最高的情绪
    let topTag: EmotionTag | null = null;
    let topCount = 0;
    for (const [tag, c] of Object.entries(counts)) {
      if (c > topCount) {
        topTag = tag as EmotionTag;
        topCount = c;
      }
    }
    const topMeta = topTag ? EMOTION_META[topTag as EmotionTag] : null;
    return { total, topTag, topMeta, topCount };
  }, [records]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>情绪记录</Text>
        <TouchableOpacity
          style={styles.headerAction}
          onPress={() => router.push('/emotion')}
        >
          <Text style={styles.headerActionText}>记录</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.skeletonWrap}>
          <SkeletonList rows={6} rowHeight={68} spacing={12} />
        </View>
      ) : records.length === 0 ? (
        <View style={styles.emptyWrap}>
          <ScenarioEmpty
            icon="📖"
            tone="warning"
            title="还没有情绪记录"
            description="今晚陪孩子一起记录今天的情绪吧"
            actionText="去记录"
            onAction={() => router.push('/emotion')}
          />
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListHeaderComponent={
            summary ? (
              <View style={styles.summary}>
                <View style={styles.summaryBlock}>
                  <Text style={styles.summaryNum}>{summary.total}</Text>
                  <Text style={styles.summaryLabel}>总记录</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryBlock}>
                  <Text style={styles.summaryEmoji}>
                    {summary.topMeta?.emoji ?? '😐'}
                  </Text>
                  <Text style={styles.summaryTopLabel}>
                    最常 · {summary.topMeta?.label ?? '—'}
                  </Text>
                  <Text style={styles.summaryTopCount}>
                    {summary.topCount} 次
                  </Text>
                </View>
              </View>
            ) : null
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cardAlt },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 28, color: c.textPrimary, fontWeight: '300', marginTop: -2 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },
  headerAction: {
    minWidth: 36,
    height: 32,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  headerActionText: { fontSize: 15, color: c.info, fontWeight: '500' },

  skeletonWrap: { padding: 16 },
  emptyWrap: { flex: 1, justifyContent: 'center' },

  listContent: { padding: 16, paddingBottom: 32 },

  summary: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  summaryBlock: { flex: 1, alignItems: 'center' },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: c.segmentBg,
  },
  summaryNum: { fontSize: 24, fontWeight: '700', color: c.warning },
  summaryLabel: { fontSize: 12, color: c.textSecondary, marginTop: 4 },
  summaryEmoji: { fontSize: 28 },
  summaryTopLabel: {
    fontSize: 13,
    color: c.textPrimary,
    fontWeight: '600',
    marginTop: 4,
  },
  summaryTopCount: { fontSize: 11, color: c.textTertiary, marginTop: 2 },

  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: c.card,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  itemFirst: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  itemLast: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    marginBottom: 16,
  },
  itemEmojiWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemEmoji: { fontSize: 24 },
  itemBody: { flex: 1 },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  itemLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
  },
  itemDate: {
    fontSize: 12,
    color: c.textTertiary,
  },
  itemNote: {
    fontSize: 14,
    color: c.textPrimary,
    lineHeight: 20,
  },
  itemNoteEmpty: {
    fontSize: 13,
    color: c.textTertiary,
    fontStyle: 'italic',
  },
});

const useStyles = createThemedStyles(makeStyles);
