/**
 * 陪伴 Tab（占位）
 *
 * 作用：
 *   - 在 Phase 1 末尾临时落地，让 5 Tab 骨架（成长/习惯/陪伴/小智的家/积分）跑起来
 *   - 实际内容由 Phase 2 的「陪伴 Tab 重构」接管
 *     （会话列表 + 情绪趋势 + 收藏，三分段整合）
 *
 * 阶段：
 *   - Phase 1（当前）：纯占位，提示"开发中"
 *   - Phase 2：替换为完整版（3 子 Tab）
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ChatTab() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <Text style={styles.emoji}>💬</Text>
        <Text style={styles.title}>陪伴 Tab</Text>
        <Text style={styles.subtitle}>Phase 2 即将上线</Text>
        <Text style={styles.hint}>
          （会话列表 + 情绪趋势 + 童言无忌收藏{'\n'}将整合到这一页）
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF9F4' },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D2B1F',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    font-weight: '600',
    color: '#FF8A65',
    marginBottom: 16,
  },
  hint: {
    fontSize: 13,
    color: '#8C7355',
    lineHeight: 22,
    textAlign: 'center',
  },
});
