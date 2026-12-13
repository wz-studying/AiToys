
import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { boxShadowOf } from '@/styles/shadow';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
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
  const styles = useStyles();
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

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: c.infoTint,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 1, blur: 5, color: c.accent, opacity: 0.08 }) },
      default: {
        boxShadow: boxShadowOf({ y: 2, blur: 8, color: c.accent, opacity: 0.08 }),
        elevation: 2,
      },
    }),
  },
  bar: {
    width: 4,
    backgroundColor: c.info,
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
    backgroundColor: c.infoTint,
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
    color: c.info,
    flex: 1,
  },
  badge: {
    backgroundColor: c.infoTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: c.info,
  },
  content: {
    paddingLeft: 2,
  },
  paragraph: {
    fontSize: 14,
    color: c.textPrimary,
    lineHeight: 22,
    marginBottom: 6,
  },
  loadingText: {
    fontSize: 13,
    color: c.textSecondary,
    fontStyle: 'italic',
    paddingTop: 4,
  },
});

const useStyles = createThemedStyles(makeStyles);
