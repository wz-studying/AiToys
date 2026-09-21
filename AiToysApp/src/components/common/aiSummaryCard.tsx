/**
 * AI 周报总结展示卡片
 *
 * 视觉：
 *  - 浅色背景（极淡蓝紫）
 *  - 左侧 4px 蓝色色条
 *  - 头部：🤖 小AI头像 + 「周报总结」标题
 *  - 内容：2-3 段文字，行距舒适
 *
 * 用法：
 *   const { paragraphs } = generateAISummary({ stats, childName });
 *   <AISummaryCard paragraphs={paragraphs} />
 */

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface Props {
  paragraphs: string[];
  /** 加载态 */
  loading?: boolean;
  /** 标题覆盖 */
  title?: string;
  /** 头像覆盖 */
  avatarEmoji?: string;
}

export function AISummaryCard({
  paragraphs,
  loading,
  title = '周报总结',
  avatarEmoji = '🤖',
}: Props) {
  if (loading) {
    return (
      <View style={styles.card}>
        <View style={styles.bar} />
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>{avatarEmoji}</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.loadingText}>AI 正在为本周生成总结...</Text>
      </View>
    );
  }

  if (!paragraphs || paragraphs.length === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <View style={styles.bar} />
      <View style={styles.body}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>{avatarEmoji}</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>AI 生成</Text>
          </View>
        </View>

        <View style={styles.content}>
          {paragraphs.map((p, i) => (
            <Text key={i} style={styles.paragraph}>
              {p}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#F5F7FF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
    ...Platform.select({
      web: { boxShadow: '0 2px 10px rgba(99, 102, 241, 0.08)' },
      default: {
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  bar: {
    width: 4,
    backgroundColor: '#6366F1',
  },
  body: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E7FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatarEmoji: {
    fontSize: 18,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4338CA',
    flex: 1,
  },
  badge: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6366F1',
  },
  content: {
    paddingLeft: 2,
  },
  paragraph: {
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 22,
    marginBottom: 6,
  },
  loadingText: {
    fontSize: 13,
    color: '#6B7280',
    fontStyle: 'italic',
    paddingTop: 4,
  },
});
