/**
 * 设备绑定页面
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Loading, EmptyState } from '@/components/common';
import { useDeviceStore, useChildStore, alert } from '@/store';
import { getOnlineStatusLabel, getDeviceTypeLabel } from '@/api/device';
import type { DeviceListItem } from '@/api/device';

export default function DeviceBindPage() {
  const router = useRouter();
  const { devices, isLoading, isScanning, fetchDevices, bindDevice, unbindDevice } = useDeviceStore();
  const { currentChild } = useChildStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDevices();
    setRefreshing(false);
  };

  const handleUnbind = (device: DeviceListItem) => {
    alert.confirm(
      '解绑确认',
      `确定要解绑设备 "${device.deviceName}" 吗？`,
      async () => {
        await unbindDevice(device.id);
      }
    );
  };

  const renderDevice = ({ item }: { item: DeviceListItem }) => (
    <TouchableOpacity
      style={styles.deviceCard}
      onPress={() => router.push(`/DeviceBind/${item.id}`)}
      onLongPress={() => handleUnbind(item)}
    >
      <View style={styles.deviceIcon}>
        <Text style={styles.deviceIconText}>
          {item.deviceType === 'plush_toy' ? '🧸' : item.deviceType === 'robot' ? '🤖' : '📱'}
        </Text>
      </View>
      <View style={styles.deviceInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.deviceName}>{item.deviceName}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.isOnline === 1 ? '#E8F5E9' : '#F5F5F5' }
          ]}>
            <View style={[
              styles.statusDot,
              { backgroundColor: item.isOnline === 1 ? '#4CAF50' : '#999' }
            ]} />
            <Text style={[
              styles.statusText,
              { color: item.isOnline === 1 ? '#4CAF50' : '#999' }
            ]}>
              {getOnlineStatusLabel(item.isOnline)}
            </Text>
          </View>
        </View>
        <Text style={styles.deviceType}>{getDeviceTypeLabel(item.deviceType)}</Text>
        {item.childName && (
          <Text style={styles.boundChild}>绑定: {item.childName}</Text>
        )}
      </View>
      {item.battery !== undefined && item.battery !== null && (
        <View style={styles.batteryContainer}>
          <Text style={styles.batteryIcon}>
            {item.battery >= 50 ? '🔋' : item.battery >= 20 ? '🪫' : '⚠️'}
          </Text>
          <Text style={styles.batteryText}>{item.battery}%</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设备绑定</Text>
        <View style={styles.placeholder} />
      </View>

      {!currentChild && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            请先选择儿童后再绑定设备
          </Text>
        </View>
      )}

      <FlatList
        data={devices}
        renderItem={renderDevice}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="📱"
            title="暂无设备"
            description="点击下方按钮扫码绑定新设备"
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      <View style={styles.footer}>
        <Button
          title="扫码绑定设备"
          onPress={() => router.push('/DeviceBind/scan')}
          disabled={!currentChild}
        />
      </View>

      {isLoading && <Loading />}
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 36,
  },
  warningBanner: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  warningText: {
    fontSize: 13,
    color: '#FF9800',
  },
  listContent: {
    padding: 12,
    flexGrow: 1,
  },
  deviceCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  deviceIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  deviceIconText: {
    fontSize: 24,
  },
  deviceInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '500',
  },
  deviceType: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  boundChild: {
    fontSize: 11,
    color: '#007AFF',
  },
  batteryContainer: {
    alignItems: 'center',
    marginLeft: 8,
  },
  batteryIcon: {
    fontSize: 18,
  },
  batteryText: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  footer: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
});
