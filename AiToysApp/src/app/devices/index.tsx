/**
 * 设备管理页（列表）
 * 路由：/devices
 *
 * 区块：
 *  1. 顶部导航（返回 / 标题 / 添加设备 ➕）
 *  2. 设备列表卡片
 *  3. 空状态（没有绑定设备时）
 *  4. 底部"设备常见问题"链接
 *
 * 交互：
 *  - 进入即拉当前孩子名下的设备（active 过滤）
 *  - 下拉刷新
 *  - 解绑确认 → 成功后从列表移除
 *  - 30 秒轮询刷新在线/电量
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Modal,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useDeviceStore, useChildStore, useAuthStore, alert } from '@/store';
import {
  deviceApi,
  type DeviceListItem,
  getDeviceTypeLabel,
} from '@/api/deviceApi';
import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';
import { PAGE_TITLE, MSG, BTN } from '@/constants/messages';
import { Button, PageHeader } from '@/components/ui';
import type { ChildListItem } from '@/api/childApi';

const DEVICE_TYPE_EMOJI: Record<string, string> = {
  plush_toy: '🧸',
  robot: '🤖',
  tablet: '📱',
};

const POLL_INTERVAL = 30_000;

export default function DevicesPage() {
  const router = useRouter();
  const { devices, isLoading, fetchDevices, unbindDevice, updateDevice } = useDeviceStore();
  const { children, currentChild, fetchChildren, selectChild } = useChildStore();
  const { user } = useAuthStore();

  const [refreshing, setRefreshing] = useState(false);
  const [filterChildId, setFilterChildId] = useState<number | null>(
    currentChild?.id ?? null,
  );
  const [pollTick, setPollTick] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 重命名弹窗状态
  const [renameTarget, setRenameTarget] = useState<DeviceListItem | null>(null);
  const [renameText, setRenameText] = useState('');
  const [renameSubmitting, setRenameSubmitting] = useState(false);
  const renameInputRef = useRef<TextInput>(null);

  // ===== 数据加载 =====
  const loadData = useCallback(async () => {
    await Promise.all([fetchDevices(), fetchChildren()]);
  }, [fetchDevices, fetchChildren]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 进入页面如果 store 里还没选孩子，默认选第一个
  useEffect(() => {
    if (!currentChild && children.length > 0) {
      selectChild(children[0].id);
      setFilterChildId(children[0].id);
    }
  }, [currentChild, children, selectChild]);

  // 30 秒轮询
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      setPollTick((t) => t + 1);
    }, POLL_INTERVAL);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // 轮询触发时静默拉一次设备列表
  useEffect(() => {
    if (pollTick === 0) return;
    fetchDevices();
  }, [pollTick, fetchDevices]);

  useFocusEffect(
    useCallback(() => {
      fetchDevices();
    }, [fetchDevices]),
  );

  // ===== 操作 =====
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const goDetail = (id: number) => {
    router.push(`/devices/${id}` as any);
  };

  const goBind = () => {
    router.push('/devices/bind' as any);
  };

  const handleUnbind = (device: DeviceListItem) => {
    alert.confirm(
      '解绑设备',
      `确认要解绑「${device.deviceName}」吗？\n解绑后需重新绑定才能使用`,
      async () => {
        const ok = await unbindDevice(device.id);
        if (ok) {
          alert.alert('成功', MSG.UnbindSuccess);
          await fetchDevices();
        } else {
          alert.alert('失败', MSG.DeviceUnbindFailed);
        }
      },
    );
  };

  // ===== 重命名 =====
  const openRename = useCallback((device: DeviceListItem) => {
    setRenameTarget(device);
    setRenameText(device.deviceName || '');
  }, []);

  const closeRename = useCallback(() => {
    if (renameSubmitting) return;
    setRenameTarget(null);
    setRenameText('');
  }, [renameSubmitting]);

  const submitRename = useCallback(async () => {
    if (!renameTarget) return;
    const trimmed = renameText.trim();
    if (!trimmed) {
      alert.alert('提示', MSG.DeviceRenameNameRequired);
      return;
    }
    if (trimmed === renameTarget.deviceName) {
      // 名称未变化，直接关闭
      closeRename();
      return;
    }
    setRenameSubmitting(true);
    try {
      const ok = await updateDevice({
        id: renameTarget.id,
        deviceName: trimmed,
      });
      if (ok) {
        alert.alert('成功', MSG.DeviceRenameSuccess.replace('{name}', trimmed));
        closeRename();
        await fetchDevices();
      } else {
        alert.alert('失败', MSG.DeviceRenameFailed);
      }
    } catch {
      alert.alert('失败', MSG.DeviceRenameFailed);
    } finally {
      setRenameSubmitting(false);
    }
  }, [renameTarget, renameText, updateDevice, fetchDevices, closeRename]);

  // ===== 过滤：当前孩子名下的设备 =====
  const filtered = filterChildId
    ? devices.filter((d) => !d.childId || d.childId === filterChildId)
    : devices;

  // ===== 渲染单卡 =====
  const findChildName = (cid?: number) => {
    if (!cid) return undefined;
    return children.find((c: ChildListItem) => c.id === cid)?.childName;
  };

  const renderItem = ({ item }: { item: DeviceListItem }) => {
    const isOnline = item.isOnline === 1;
    const battery = typeof item.battery === 'number' ? item.battery : undefined;
    const lowBattery = typeof battery === 'number' && battery < 20;
    const childName = item.childName || findChildName(item.childId);
    const hour = new Date().getHours();
    const modeLabel = hour >= 6 && hour < 19 ? '☀️ 日间' : '🌙 夜间';
    const modeColor = hour >= 6 && hour < 19 ? '#FF9500' : '#5856D6';

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => goDetail(item.id)}
        activeOpacity={0.85}
      >
        <View style={styles.cardMain}>
          <View style={styles.iconWrap}>
            <Text style={styles.iconText}>
              {DEVICE_TYPE_EMOJI[item.deviceType] || '📱'}
            </Text>
          </View>

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {item.deviceName}
            </Text>
            <Text style={styles.sn} numberOfLines={1}>
              SN: {item.deviceSn}
            </Text>
            {childName ? (
              <Text style={styles.childLine} numberOfLines={1}>
                👶 {childName}
              </Text>
            ) : (
              <Text style={styles.childLine} numberOfLines={1}>
                👶 未绑定孩子
              </Text>
            )}
          </View>

          <View style={styles.statusCol}>
            <View
              style={[
                styles.onlineBadge,
                { backgroundColor: isOnline ? '#DFF7E0' : '#FFE5E5' },
              ]}
            >
              <View
                style={[
                  styles.onlineDot,
                  { backgroundColor: isOnline ? '#34C759' : '#FF3B30' },
                ]}
              />
              <Text
                style={[
                  styles.onlineText,
                  { color: isOnline ? '#1F7A2A' : '#A6201A' },
                ]}
              >
                {isOnline ? '在线' : '离线'}
              </Text>
            </View>

            {typeof battery === 'number' ? (
              <Text
                style={[
                  styles.battery,
                  lowBattery && styles.batteryLow,
                ]}
              >
                🔋 {battery}%
              </Text>
            ) : null}

            <View style={[styles.modeChip, { backgroundColor: modeColor + '22' }]}>
              <Text style={[styles.modeText, { color: modeColor }]}>
                {modeLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => goDetail(item.id)}
          >
            <Text style={styles.editBtnText}>✏️ 编辑</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.renameBtn]}
            onPress={() => openRename(item)}
          >
            <Text style={styles.renameBtnText}>✏️ 重命名</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.unbindBtn]}
            onPress={() => handleUnbind(item)}
          >
            <Text style={styles.unbindBtnText}>🔗 解绑</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <ScenarioEmpty {...EMPTY_SCENARIOS.device} onAction={goBind} />
  );

  // ===== 骨架 =====
  const renderSkeleton = () => (
    <View style={{ padding: 16 }}>
      <SkeletonList rows={2} />
    </View>
  );

  // ===== 切换孩子的过滤条 =====
  const renderFilterRow = () => {
    if (children.length <= 1) return null;
    return (
      <View style={styles.filterRow}>
        {children.map((c: ChildListItem) => {
          const active = filterChildId === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilterChildId(c.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.filterTextActive,
                ]}
              >
                {c.childName}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          style={[styles.filterChip, styles.filterChipAll]}
          onPress={() => setFilterChildId(null)}
        >
          <Text style={styles.filterText}>全部</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <PageHeader
        title={PAGE_TITLE.DeviceList}
        onBack={() => router.back()}
        rightSlot={
          <TouchableOpacity onPress={goBind} style={styles.addBtn}>
            <Text style={styles.addBtnText}>＋</Text>
          </TouchableOpacity>
        }
      />

      {renderFilterRow()}

      {isLoading && filtered.length === 0 ? (
        renderSkeleton()
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 底部常见问题 */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          onPress={() =>
            alert.alert(MSG.DeviceFAQTitle, MSG.DeviceFAQContent)
          }
        >
          <Text style={styles.bottomLink}>设备常见问题 ›</Text>
        </TouchableOpacity>
      </View>

      {/* 重命名弹窗 */}
      <Modal
        visible={!!renameTarget}
        transparent
        animationType="fade"
        onRequestClose={closeRename}
      >
        <Pressable style={styles.renameMask} onPress={closeRename}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.renameKbWrapper}
          >
            <Pressable style={styles.renamePanel} onPress={() => {}}>
              <Text style={styles.renameTitle}>{MSG.DeviceRenameTitle}</Text>
              <Text style={styles.renameSubtitle} numberOfLines={1}>
                {renameTarget?.deviceName}
              </Text>

              <TextInput
                ref={renameInputRef}
                style={styles.renameInput}
                value={renameText}
                onChangeText={setRenameText}
                placeholder={MSG.DeviceRenamePlaceholder}
                placeholderTextColor="#9CA3AF"
                maxLength={30}
                editable={!renameSubmitting}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={submitRename}
              />
              <Text style={styles.renameCounter}>{renameText.length}/30</Text>

              <View style={styles.renameBtnRow}>
                <TouchableOpacity
                  style={[styles.renameModalBtn, styles.renameCancelBtn]}
                  onPress={closeRename}
                  disabled={renameSubmitting}
                >
                  <Text style={styles.renameCancelText}>{MSG.Cancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.renameModalBtn,
                    styles.renameConfirmBtn,
                    renameSubmitting && styles.renameConfirmBtnDisabled,
                  ]}
                  onPress={submitRename}
                  disabled={renameSubmitting}
                >
                  <Text style={styles.renameConfirmText}>
                    {renameSubmitting ? '保存中...' : (BTN.Save ?? '保存')}
                  </Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },

  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '300',
  },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    marginRight: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActive: {
    backgroundColor: '#E8F2FF',
    borderColor: '#007AFF',
  },
  filterChipAll: {},
  filterText: { fontSize: 13, color: '#6B7280' },
  filterTextActive: { color: '#007AFF', fontWeight: '600' },

  list: {
    padding: 16,
    paddingBottom: 32,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  skeletonCard: { opacity: 0.6 },
  cardMain: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 26 },

  info: { flex: 1, minWidth: 0 },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  sn: {
    fontSize: 12,
    color: '#9AA3B2',
    marginBottom: 2,
  },
  childLine: {
    fontSize: 12,
    color: '#6B7280',
  },

  statusCol: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 4,
  },
  onlineDot: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
  onlineText: { fontSize: 11, fontWeight: '600' },
  battery: {
    fontSize: 12,
    color: '#0F172A',
    marginBottom: 4,
    fontWeight: '600',
  },
  batteryLow: { color: '#FF3B30' },
  modeChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  modeText: { fontSize: 11, fontWeight: '600' },

  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  editBtn: { backgroundColor: '#F3F4F6' },
  editBtnText: { color: '#0F172A', fontSize: 14, fontWeight: '600' },
  renameBtn: { backgroundColor: '#E8F2FF' },
  renameBtnText: { color: '#007AFF', fontSize: 14, fontWeight: '600' },
  unbindBtn: { backgroundColor: '#FFF1F1' },
  unbindBtnText: { color: '#FF3B30', fontSize: 14, fontWeight: '600' },

  // 重命名弹窗
  renameMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  renameKbWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  renamePanel: {
    width: '85%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 22,
  },
  renameTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  renameSubtitle: {
    fontSize: 12,
    color: '#9AA3B2',
    textAlign: 'center',
    marginBottom: 16,
  },
  renameInput: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  renameCounter: {
    fontSize: 11,
    color: '#9AA3B2',
    textAlign: 'right',
    marginTop: 6,
    marginBottom: 18,
  },
  renameBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  renameModalBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  renameCancelBtn: {
    backgroundColor: '#F3F4F6',
  },
  renameCancelText: {
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '600',
  },
  renameConfirmBtn: {
    backgroundColor: '#007AFF',
  },
  renameConfirmBtnDisabled: {
    opacity: 0.6,
  },
  renameConfirmText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  skeletonLine: {
    height: 14,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    marginVertical: 4,
    width: '85%',
  },

  empty: { alignItems: 'center', paddingVertical: 80, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 72, marginBottom: 16 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  bindBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 10,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(0, 122, 255, 0.3)' },
      default: {
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  bindBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  bottomBar: {
    paddingVertical: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  bottomLink: { fontSize: 14, color: '#007AFF', fontWeight: '500' },
});
