/**
 * 设备管理（列表）页面
 * - 列出本账号下所有已注册的设备
 * - 每张卡片展示设备基础信息：图标、名称、绑定儿童、类型、在线状态、电量
 * - 点击进入设备详情/监控页
 * - 卡片右侧 ⋯ 按钮唤出操作菜单（解绑 / 解绑并删除）；点击空白处关闭
 * - 下拉刷新
 * - 顶部"+"按钮：手动输入 SN 添加设备；底部"扫码绑定设备"按钮：模拟扫码
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useDeviceStore, useChildStore, alert } from '@/store';
import {
  type DeviceListItem,
  getOnlineStatusLabel,
  getDeviceTypeLabel,
  getDeviceStatusLabel,
} from '@/api/device';
import type { ChildListItem } from '@/api/child';

const DEVICE_TYPE_EMOJI: Record<string, string> = {
  plush_toy: '🧸',
  robot: '🤖',
  tablet: '📱',
};

// 当前状态描述保留字段，便于以后扩展详情弹窗中引用

export default function DeviceBindPage() {
  const router = useRouter();
  const { devices, isLoading, fetchDevices, unbindDevice, deleteDevice } =
    useDeviceStore();
  const { children, fetchChildren } = useChildStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useFocusEffect(
    useCallback(() => {
      fetchDevices();
    }, [fetchDevices]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchDevices(), fetchChildren()]);
    } finally {
      setRefreshing(false);
    }
  };

  const goDetail = (id: number) => {
    router.push({ pathname: '/DeviceBind/[id]', params: { id } });
  };

  const handleUnbind = (device: DeviceListItem) => {
    if (device.isOnline === 1) {
      alert.show('提示', '设备当前在线，请先在设备上结束对话再解绑');
      return;
    }
    alert.confirm(
      '解绑设备',
      `确定要从账号中解绑「${device.deviceName}」吗？解绑后可在「已注册设备」中找到，再次绑定即可恢复关联。`,
      async () => {
        const ok = await unbindDevice(device.id);
        if (ok) {
          alert.show('成功', '已解绑');
        }
      },
    );
  };

  const handleDelete = (device: DeviceListItem) => {
    const isBound = !!device.userId;
    alert.confirm(
      '删除设备',
      isBound
        ? `将解绑「${device.deviceName}」并彻底删除，不可恢复`
        : `将彻底删除「${device.deviceName}」，不可恢复`,
      async () => {
        if (isBound) {
          const unbound = await unbindDevice(device.id);
          if (!unbound) {
            alert.show('提示', '解绑失败，已中止删除');
            return;
          }
        }
        const ok = await deleteDevice(device.id);
        if (ok) {
          alert.show('成功', isBound ? '已解绑并删除' : '已删除');
        }
      },
    );
  };

  const openActionSheet = (device: DeviceListItem) => {
    const isBound = !!device.userId;
    const isOnline = device.isOnline === 1;

    const buttons: Array<{
      text: string;
      onPress?: () => void;
      style?: 'default' | 'cancel' | 'destructive';
    }> = [];

    if (isBound) {
      buttons.push({
        text: isOnline ? '解绑（需先离线）' : '解绑',
        style: 'destructive',
        onPress: () => {
          if (isOnline) {
            alert.alert('提示', '设备在线，请先让设备离线');
            return;
          }
          handleUnbind(device);
        },
      });
    }

    buttons.push({
      text: isBound ? '解绑并删除' : '删除设备',
      style: 'destructive',
      onPress: () => handleDelete(device),
    });

    alert.show(
      device.deviceName,
      isBound ? '保留可再次绑定，或彻底移除' : '彻底移除，不可恢复',
      buttons,
    );
  };

  const findChildName = (childId?: number) => {
    if (!childId) return undefined;
    return children.find((c: ChildListItem) => c.id === childId)?.childName;
  };

  const renderDevice = ({ item }: { item: DeviceListItem }) => {
    const isOnline = item.isOnline === 1;
    const statusOk = item.status === 1;
    const boundChildName = item.childId
      ? item.childName || findChildName(item.childId)
      : undefined;

    return (
      <TouchableOpacity
        style={styles.deviceCard}
        onPress={() => goDetail(item.id)}
        activeOpacity={0.75}
      >
        <View style={styles.deviceIcon}>
          <Text style={styles.deviceIconText}>
            {DEVICE_TYPE_EMOJI[item.deviceType] || '📱'}
          </Text>
        </View>

        <View style={styles.deviceInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.deviceName} numberOfLines={1}>
              {item.deviceName}
            </Text>
            {item.userId ? (
              item.childId ? (
                <View style={styles.boundTag}>
                  <Text style={styles.boundTagText}>已绑定儿童</Text>
                </View>
              ) : (
                <View style={styles.boundTag}>
                  <Text style={styles.boundTagText}>已绑定账号</Text>
                </View>
              )
            ) : (
              <View style={styles.unboundTag}>
                <Text style={styles.unboundTagText}>未绑定</Text>
              </View>
            )}
          </View>

          <Text style={styles.deviceType} numberOfLines={1}>
            {getDeviceTypeLabel(item.deviceType)} · SN {item.deviceSn}
          </Text>

          <View style={styles.metaRow}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isOnline && statusOk ? '#E8F5E9' : '#FFF7E6',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: !statusOk
                      ? '#FA8C16'
                      : isOnline
                      ? '#52C41A'
                      : '#999',
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color: !statusOk
                      ? '#FA8C16'
                      : isOnline
                      ? '#52C41A'
                      : '#999',
                  },
                ]}
              >
                {statusOk
                  ? getOnlineStatusLabel(item.isOnline)
                  : getDeviceStatusLabel(item.status)}
              </Text>
            </View>

            {boundChildName ? (
              <Text style={styles.boundChild} numberOfLines={1}>
                👶 {boundChildName}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.rightCol}>
          {item.battery !== undefined && item.battery !== null ? (
            <View style={styles.batteryBox}>
              <Text style={styles.batteryIcon}>
                {item.battery >= 50 ? '🔋' : item.battery >= 20 ? '🪫' : '⚠️'}
              </Text>
              <Text style={styles.batteryText}>{item.battery}%</Text>
            </View>
          ) : null}
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={(e) => {
              e.stopPropagation?.();
              openActionSheet(item);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.moreBtnText}>⋯</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emoji}>📡</Text>
      <Text style={styles.emptyText}>还没有任何设备</Text>
      <Text style={styles.hint}>
        点击右上角"+ 添加设备"注册新设备，或点击下方按钮扫码绑定
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设备管理</Text>
        <TouchableOpacity
          style={styles.headerAction}
          onPress={() => router.push('/DeviceBind/scan')}
        >
          <Text style={styles.headerActionText}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNum}>{devices.length}</Text>
          <Text style={styles.summaryLabel}>总计</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: '#52C41A' }]}>
            {devices.filter((d) => d.isOnline === 1 && d.status === 1).length}
          </Text>
          <Text style={styles.summaryLabel}>在线</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: '#007AFF' }]}>
            {devices.filter((d) => !!d.userId).length}
          </Text>
          <Text style={styles.summaryLabel}>已绑定账号</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text
            style={[
              styles.summaryNum,
              { color: '#FA8C16' },
            ]}
          >
            {devices.filter((d) => d.battery !== undefined && d.battery < 20)
              .length}
          </Text>
          <Text style={styles.summaryLabel}>低电量</Text>
        </View>
      </View>

      <FlatList
        data={devices}
        renderItem={renderDevice}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.scanBtn}
          onPress={() => router.push('/DeviceBind/scan')}
          activeOpacity={0.8}
        >
          <Text style={styles.scanBtnIcon}>📷</Text>
          <Text style={styles.scanBtnText}>扫码绑定新设备</Text>
        </TouchableOpacity>
        <Text style={styles.tip}>点击 ⋯ 可「解绑」或「解绑并删除」设备</Text>
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color="#007AFF" />
        </View>
      ) : null}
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
  headerAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerActionText: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '600',
  },
  summaryBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNum: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  summaryLabel: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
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
    width: 52,
    height: 52,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  deviceIconText: {
    fontSize: 28,
  },
  deviceInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
    flexShrink: 1,
  },
  boundTag: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  boundTagText: {
    fontSize: 10,
    color: '#007AFF',
    fontWeight: '500',
  },
  unboundTag: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  unboundTagText: {
    fontSize: 10,
    color: '#999',
  },
  deviceType: {
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 8,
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
  boundChild: {
    fontSize: 11,
    color: '#007AFF',
    flexShrink: 1,
  },
  rightCol: {
    alignItems: 'flex-end',
    marginLeft: 8,
    minWidth: 40,
  },
  batteryBox: {
    alignItems: 'center',
    marginBottom: 4,
  },
  batteryIcon: {
    fontSize: 18,
  },
  batteryText: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  moreBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  moreBtnText: {
    fontSize: 20,
    color: '#666',
    fontWeight: '700',
    lineHeight: 22,
    marginTop: -3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 18,
  },
  footer: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  scanBtn: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  scanBtnIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  scanBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tip: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
