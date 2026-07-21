/**
 * 积分 Tab
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function PointsScreen() {
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerCard}>
          <Text style={styles.headerLabel}>当前积分</Text>
          <Text style={styles.headerNumber}>0</Text>
          <Text style={styles.headerHint}>完成打卡任务获取积分</Text>
        </View>

        <Text style={styles.sectionTitle}>积分规则</Text>
        <View style={styles.rulesCard}>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>📚</Text>
            <Text style={styles.ruleText}>阅读打卡 +5 积分</Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>🏃</Text>
            <Text style={styles.ruleText}>运动打卡 +5 积分</Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>🌙</Text>
            <Text style={styles.ruleText}>早睡打卡 +5 积分</Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleIcon}>🔥</Text>
            <Text style={styles.ruleText}>连续打卡奖励翻倍</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>积分排行</Text>
        <View style={styles.leaderboard}>
          <View style={styles.leaderItem}>
            <Text style={styles.rank}>🥇</Text>
            <Text style={styles.rankName}>小明</Text>
            <Text style={styles.rankPoints}>1200 分</Text>
          </View>
          <View style={styles.leaderItem}>
            <Text style={styles.rank}>🥈</Text>
            <Text style={styles.rankName}>小红</Text>
            <Text style={styles.rankPoints}>980 分</Text>
          </View>
          <View style={styles.leaderItem}>
            <Text style={styles.rank}>🥉</Text>
            <Text style={styles.rankName}>小华</Text>
            <Text style={styles.rankPoints}>860 分</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    padding: 16,
  },
  headerCard: {
    backgroundColor: '#FF9800',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  headerLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  headerNumber: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  headerHint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  rulesCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  ruleItem: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  ruleIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  ruleText: {
    fontSize: 15,
    color: '#333',
  },
  leaderboard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  leaderItem: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  rank: {
    fontSize: 24,
    marginRight: 12,
  },
  rankName: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  rankPoints: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF9800',
  },
};
