/**
 * 习惯任务创建页（占位）
 *
 * 完整实现待后续任务补充。
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { palette, spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';

export default function HabitTaskCreate() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>创建任务</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.emoji}>🚧</Text>
        <Text style={styles.descTitle}>创建任务功能开发中</Text>
        <Text style={styles.descSub}>
          后续迭代将提供图标、提醒时间、重复规则等编辑功能
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  back: { fontSize: 24, color: palette.text.primary, paddingHorizontal: 4 },
  title: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginLeft: spacing.xs,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emoji: { fontSize: 56, marginBottom: spacing.md },
  descTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  descSub: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
