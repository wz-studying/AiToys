/**
 * FavoriteQuotesPage - 童言无忌收藏夹
 *
 * 路由：/favorite-quotes
 *
 * 功能：
 *  - 时间轴展示所有收藏的对话
 *  - 每条：日期 + 对话内容 + 孩子年龄段
 *  - 右上角分享按钮（生成"小明语录"卡片分享）
 *  - 点击卡片跳回对话详情
 *  - 长按删除
 */

import React, { useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PageHeader } from '@/components/ui';
import { useChildStore } from '@/store';
import { useFavoriteQuoteStore, type MarkedQuote } from '@/store/useFavoriteQuoteStore';
import { toast } from '@/store/useToastStore';
import { palette, spacing, radius } from '@/styles/designTokens';

const BG = '#FFF8F0';

function calcAgeYearsMonths(birthDate?: string): string {
  if (!birthDate) return '';
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months--;
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 0) return '';
  if (years === 0) return `${months}个月`;
  return months === 0 ? `${years}岁` : `${years}岁${months}个月`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export default function FavoriteQuotesPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const hydrate = useFavoriteQuoteStore((s) => s.hydrate);
  const quotes = useFavoriteQuoteStore((s) =>
    childId != null ? s.listForChild(childId) : [],
  );
  const unmark = useFavoriteQuoteStore((s) => s.unmark);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const ageLabel = useMemo(
    () => calcAgeYearsMonths((currentChild as any)?.birthday),
    [currentChild],
  );

  const handleShareOne = useCallback(
    async (q: MarkedQuote) => {
      try {
        const lines = [
          '📖 ' + (currentChild?.name ?? '孩子') + '语录',
          '',
          `"${q.content}"`,
          '',
          `—— ${currentChild?.name ?? '孩子'} ${ageLabel}`,
          `  ${formatDate(q.createdAt)}`,
          '',
          '来自小智陪伴 App',
        ];
        await Share.share({
          title: `${currentChild?.name ?? '孩子'}语录`,
          message: lines.join('\n'),
        });
      } catch {
        /* user cancel */
      }
    },
    [currentChild?.name, ageLabel],
  );

  const handleShareAll = useCallback(async () => {
    if (quotes.length === 0) {
      toast.info('还没有收藏');
      return;
    }
    const top = quotes.slice(0, 10);
    const text =
      `📖 ${currentChild?.name ?? '孩子'}的语录合集\n\n` +
      top.map((q) => `• "${q.content}"`).join('\n') +
      `\n\n—— 共 ${quotes.length} 条精选\n来自小智陪伴 App`;
    try {
      await Share.share({ title: '童言无忌语录合集', message: text });
    } catch {
      /* cancel */
    }
  }, [quotes, currentChild?.name]);

  const handlePressItem = useCallback(
    (q: MarkedQuote) => {
      if (!q.sessionId) {
        toast.info('该对话已不可追溯');
        return;
      }
      router.push(`/chat/session/${q.sessionId}` as any);
    },
    [router],
  );

  const handleLongPressItem = useCallback(
    (q: MarkedQuote) => {
      if (!childId) return;
      Alert.alert('取消收藏', '是否从收藏夹移除这条对话？', [
        { text: '取消', style: 'cancel' },
        {
          text: '移除',
          style: 'destructive',
          onPress: () => {
            unmark(childId, q.id);
            toast.info('已移除');
          },
        },
      ]);
    },
    [childId, unmark],
  );

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader
        title={`❤️ ${currentChild?.name ?? '孩子'}语录`}
        onBack={() => router.back()}
        rightSlot={
          <TouchableOpacity onPress={handleShareAll} hitSlop={10}>
            <Text style={styles.shareBtn}>📤 分享</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {quotes.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconCircle}>
              <Text style={styles.emptyEmoji}>💝</Text>
            </View>
            <Text style={styles.emptyTitle}>
              {(currentChild?.name ?? '孩子')}还没收藏过童言
            </Text>
            <Text style={styles.emptyDesc}>
              在和小智的对话中，长按有趣的对话就能收藏哦{"\n"}
              每一句都是珍贵的成长足迹
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.push('/chat' as any)}
            >
              <Text style={styles.primaryBtnText}>💬 去收集童言</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            {/* 顶部统计条 */}
            <View style={styles.statsBar}>
              <Text style={styles.statsText}>
                共 <Text style={styles.statsHighlight}>{quotes.length}</Text>{' '}
                条精选
              </Text>
              <Text style={styles.statsHint}>长按可移除</Text>
            </View>

            {/* 分享首条 */}
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>📖 语录</Text>
              <Text style={styles.heroQuote}>"{quotes[0].content}"</Text>
              <View style={styles.heroFooter}>
                <Text style={styles.heroFooterText}>
                  —— {currentChild?.name ?? '孩子'}{' '}
                  {ageLabel || ''} · {formatDate(quotes[0].createdAt)}
                </Text>
                <TouchableOpacity onPress={() => handleShareOne(quotes[0])}>
                  <Text style={styles.heroShareBtn}>📤 分享</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 时间轴列表 */}
            {quotes.slice(1).map((q, idx) => (
              <View key={q.id} style={styles.timelineRow}>
                <View style={styles.timelineLeft}>
                  <View style={styles.timelineDot} />
                  {idx !== quotes.length - 2 ? (
                    <View style={styles.timelineLine} />
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.timelineCard}
                  activeOpacity={0.85}
                  onPress={() => handlePressItem(q)}
                  onLongPress={() => handleLongPressItem(q)}
                >
                  <Text style={styles.timelineDate}>
                    {formatDate(q.createdAt)}
                  </Text>
                  <Text style={styles.timelineContent}>"{q.content}"</Text>
                  <View style={styles.timelineFooter}>
                    <Text style={styles.timelineFooterText}>
                      {ageLabel ? `${currentChild?.name} ${ageLabel}` : ''}
                    </Text>
                    <View style={styles.timelineFooterActions}>
                      <TouchableOpacity onPress={() => handleShareOne(q)}>
                        <Text style={styles.timelineShareBtn}>📤</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            ))}

            <View style={{ height: 32 }} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  scroll: { padding: spacing.md },
  shareBtn: {
    fontSize: 14,
    color: '#9A3412',
    fontWeight: '600',
  },

  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFF7E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  primaryBtn: {
    backgroundColor: '#FF8A65',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(255, 138, 101, 0.3)' },
      default: {
        shadowColor: '#FF8A65',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 8,
    marginBottom: 8,
  },
  statsText: {
    fontSize: 13,
    color: '#6B7280',
  },
  statsHighlight: {
    color: '#EA580C',
    fontSize: 16,
    fontWeight: '700',
  },
  statsHint: {
    fontSize: 11,
    color: '#9CA3AF',
  },

  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...Platform.select({
      web: { boxShadow: '0 4px 16px rgba(255, 138, 101, 0.15)' },
      default: {
        shadowColor: '#FF8A65',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 3,
      },
    }),
  },
  heroLabel: {
    fontSize: 12,
    color: '#9A3412',
    fontWeight: '600',
    marginBottom: 6,
  },
  heroQuote: {
    fontSize: 18,
    color: '#0F172A',
    fontWeight: '600',
    lineHeight: 26,
    marginBottom: 12,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroFooterText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },
  heroShareBtn: {
    fontSize: 13,
    color: '#FF8A65',
    fontWeight: '600',
  },

  timelineRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  timelineLeft: {
    width: 20,
    alignItems: 'center',
    paddingTop: 12,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF8A65',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#FFE0CC',
    marginTop: 4,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.md,
    marginLeft: 4,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.04)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  timelineDate: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 6,
  },
  timelineContent: {
    fontSize: 15,
    color: '#0F172A',
    lineHeight: 22,
    marginBottom: 8,
  },
  timelineFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineFooterText: {
    fontSize: 11,
    color: '#9CA3AF',
    flex: 1,
  },
  timelineFooterActions: {
    flexDirection: 'row',
    gap: 8,
  },
  timelineShareBtn: {
    fontSize: 14,
    padding: 4,
  },
});
