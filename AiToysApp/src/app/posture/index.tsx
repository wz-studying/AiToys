/**
 * 坐姿监测页面
 * 路由：/posture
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
import { PostureTipBar } from '@/components/business';
import { Loading, EmptyState } from '@/components/common';
import { usePostureStore, useDeviceStore, useChildStore } from '@/store';
import { formatDuration, calculateGoodPostureRate } from '@/types/posture.types';
import type { PostureReport } from '@/types';

export default function PosturePage() {
  const { currentChild } = useChildStore();
  const { currentDevice } = useDeviceStore();
  const {
    realTimeStatus,
    currentReport,
    isLoading,
    fetchRealTimeStatus,
    fetchReport,
  } = usePostureStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (currentDevice && currentChild) {
      loadData();
      // 定时刷新实时状态
      const interval = setInterval(() => {
        fetchRealTimeStatus(String(currentDevice.id));
      }, 5000);
      
      return () => clearInterval(interval);
    }
  }, [currentDevice, currentChild]);

  const loadData = async () => {
    if (!currentDevice || !currentChild) return;
    
    await fetchRealTimeStatus(String(currentDevice.id));
    await fetchReport(String(currentChild.id), new Date().toISOString().split('T')[0]);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const renderPostureStats = (report: PostureReport) => {
    const goodRate = calculateGoodPostureRate(
      report.goodPostureDuration,
      report.totalDuration
    );

    return (
      <View style={styles.statsCard}>
        <Text style={styles.cardTitle}>今日统计</Text>
        
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatDuration(report.totalDuration)}</Text>
            <Text style={styles.statLabel}>监测时长</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>
              {report.goodPostureRate}%
            </Text>
            <Text style={styles.statLabel}>良好率</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#FF9800' }]}>
              {report.alertCount}
            </Text>
            <Text style={styles.statLabel}>提醒次数</Text>
          </View>
        </View>

        {/* 坐姿分布 */}
        <View style={styles.distributionSection}>
          <Text style={styles.distributionTitle}>坐姿分布</Text>
          <View style={styles.distributionBars}>
            <DistributionBar label="标准" value={report.postureDistribution.normal} color="#4CAF50" />
            <DistributionBar label="低头" value={report.postureDistribution.low_head} color="#FF9800" />
            <DistributionBar label="驼背" value={report.postureDistribution.hunchback} color="#F44336" />
            <DistributionBar label="躺卧" value={report.postureDistribution.lying} color="#9E9E9E" />
          </View>
        </View>
      </View>
    );
  };

  if (!currentDevice) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          icon="🪑"
          title="暂无设备"
          description="请先绑定设备以开启坐姿监测"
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
        {/* 实时坐姿状态 */}
        {realTimeStatus && currentChild && (
          <View style={styles.realtimeCard}>
            <Text style={styles.cardTitle}>实时状态</Text>
            <PostureTipBar
              status={realTimeStatus.status}
              age={currentChild.age}
              duration={realTimeStatus.duration}
              style={styles.tipBar}
            />
          </View>
        )}

        {/* 今日统计 */}
        {currentReport && renderPostureStats(currentReport)}

        {/* 建议 */}
        {currentReport && (
          <View style={styles.adviceCard}>
            <Text style={styles.cardTitle}>护眼建议</Text>
            <Text style={styles.adviceText}>{currentReport.advice}</Text>
          </View>
        )}
      </ScrollView>

      {isLoading && <Loading />}
    </SafeAreaView>
  );
}

const DistributionBar: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <View style={styles.distributionItem}>
    <View style={styles.distributionHeader}>
      <Text style={styles.distributionLabel}>{label}</Text>
      <Text style={styles.distributionValue}>{value}%</Text>
    </View>
    <View style={styles.distributionBar}>
      <View
        style={[
          styles.distributionFill,
          { width: `${value}%`, backgroundColor: color },
        ]}
      />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
  },
  realtimeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  tipBar: {},
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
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
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
  },
  statLabel: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  distributionSection: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  distributionTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
    marginBottom: 12,
  },
  distributionBars: {},
  distributionItem: {
    marginBottom: 10,
  },
  distributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  distributionLabel: {
    fontSize: 13,
    color: '#666',
  },
  distributionValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500',
  },
  distributionBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  distributionFill: {
    height: '100%',
    borderRadius: 4,
  },
  adviceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
  },
  adviceText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
});
