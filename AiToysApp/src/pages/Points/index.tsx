/**
 * 积分中心页面
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { EmptyState } from '@/components/common';
import { usePointsStore, useChildStore } from '@/store';
import { formatPoints, getPointsTypeLabel, getPointsTypeIcon } from '@/api/points';
import type { PointsTransaction } from '@/api/points';

export default function PointsPage() {
  const { currentChild } = useChildStore();
  const {
    account,
    transactions,
    isLoading,
    fetchAccount,
    fetchTransactions,
  } = usePointsStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (currentChild) {
      loadData();
    }
  }, [currentChild]);

  const loadData = async () => {
    if (!currentChild) return;
    await Promise.all([
      fetchAccount(currentChild.id),
      fetchTransactions(currentChild.id),
    ]);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const renderTransaction = ({ item }: { item: PointsTransaction }) => (
    <View style={styles.transactionItem}>
      <View style={styles.transactionLeft}>
        <Text style={styles.transactionIcon}>
          {getPointsTypeIcon(item.type)}
        </Text>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionType}>
            {getPointsTypeLabel(item.type)}
          </Text>
          {item.remark && (
            <Text style={styles.transactionRemark}>{item.remark}</Text>
          )}
        </View>
      </View>
      <Text style={[
        styles.transactionPoints,
        item.amount > 0 ? styles.pointsIncrease : styles.pointsDecrease
      ]}>
        {item.amount > 0 ? '+' : ''}{item.amount}
      </Text>
    </View>
  );

  if (!currentChild) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          icon="⭐"
          title="请先选择儿童"
          description="请在儿童档案中选择一个儿童后再查看积分"
        />
      </SafeAreaView>
    );
  }

  if (!account) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          icon="⭐"
          title="暂无积分信息"
          description="暂无积分账户信息"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* 积分账户卡片 */}
        <View style={styles.accountCard}>
          <View style={styles.accountHeader}>
            <Text style={styles.accountChild}>{currentChild.name}</Text>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>
                Lv.{Math.floor(account.totalPoints / 100) + 1}
              </Text>
            </View>
          </View>

          <View style={styles.pointsDisplay}>
            <Text style={styles.pointsValue}>{formatPoints(account.availablePoints)}</Text>
            <Text style={styles.pointsLabel}>可用积分</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatPoints(account.totalPoints)}</Text>
              <Text style={styles.statLabel}>累计获得</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatPoints(account.usedPoints)}</Text>
              <Text style={styles.statLabel}>已使用</Text>
            </View>
          </View>
        </View>

        {/* 积分记录 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>积分记录</Text>

          {transactions.length === 0 ? (
            <EmptyState
              icon="📝"
              title="暂无记录"
              description="完成任务可以获得积分哦"
            />
          ) : (
            <View style={styles.transactionList}>
              {transactions.map((item) => (
                <View key={item.id}>
                  {renderTransaction({ item })}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 12,
  },
  accountCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  accountChild: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  levelBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  levelText: {
    fontSize: 12,
    color: '#FF9800',
    fontWeight: '500',
  },
  pointsDisplay: {
    alignItems: 'center',
    marginBottom: 12,
  },
  pointsValue: {
    fontSize: 40,
    fontWeight: '700',
    color: '#FF9800',
  },
  pointsLabel: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  section: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  transactionList: {
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  transactionInfo: {},
  transactionType: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  transactionRemark: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  transactionPoints: {
    fontSize: 16,
    fontWeight: '600',
  },
  pointsIncrease: {
    color: '#4CAF50',
  },
  pointsDecrease: {
    color: '#FF5252',
  },
});
