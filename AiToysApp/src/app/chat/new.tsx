/**
 * 新建会话页
 *
 * 入口：/chat/new?childId=xx
 *
 * 流程：
 *  - 若 query 有 childId 且有效：直接进入设备选择
 *  - 选设备（必填，后端强制 deviceId）
 *  - 设置标题（可选）
 *  - 调用 sessionApi.createSession 创建
 *  - 跳转到 /chat/[id]
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useChildStore, useDeviceStore, useChatStore, alert } from '@/store';
import { sessionApi } from '@/api';
import type { ChildListItem } from '@/api/child';
import type { DeviceListItem } from '@/api/device';

type Step = 'child' | 'device' | 'title';

const DEVICE_TYPE_EMOJI: Record<string, string> = {
  plush_toy: '🧸',
  robot: '🤖',
  tablet: '📱',
};

export default function NewChatPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ childId?: string }>();

  const { children, fetchChildren } = useChildStore();
  const { devices, fetchDevices } = useDeviceStore();

  const [step, setStep] = useState<Step>(
    params.childId && Number(params.childId) > 0 ? 'device' : 'child',
  );
  const [selectedChildId, setSelectedChildId] = useState<number | null>(
    params.childId && Number(params.childId) > 0 ? Number(params.childId) : null,
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    if (selectedChildId) {
      fetchDevices();
    }
  }, [selectedChildId, fetchDevices]);

  const selectedChild = useMemo<ChildListItem | undefined>(
    () => children.find((c) => c.id === selectedChildId),
    [children, selectedChildId],
  );

  // 该儿童绑定的可用设备（仅 status=1 正常）
  const childDevices = useMemo<DeviceListItem[]>(() => {
    if (!selectedChildId) return [];
    return devices.filter(
      (d) => d.childId === selectedChildId && d.status === 1,
    );
  }, [devices, selectedChildId]);

  const handleSelectChild = (childId: number) => {
    setSelectedChildId(childId);
    setSelectedDeviceId(null);
    setStep('device');
  };

  const handleSelectDevice = (deviceId: number) => {
    setSelectedDeviceId(deviceId);
    setStep('title');
  };

  const handleCreate = useCallback(async () => {
    if (!selectedChildId || !selectedDeviceId) {
      alert.show('提示', '请选择儿童和设备');
      return;
    }
    setSubmitting(true);
    try {
      const conv = await sessionApi.createSession({
        childId: selectedChildId,
        deviceId: selectedDeviceId,
        title: sessionTitle.trim() || undefined,
      });
      // 把会话元信息同步到 store
      useChatStore.getState().setConversationMeta(
        conv.title ?? null,
        conv.modelName ?? null,
      );
      router.push({
        pathname: '/chat/[id]',
        params: { id: conv.id, childId: selectedChildId },
      });
    } catch (e: unknown) {
      const msg =
        e && typeof e === 'object' && 'message' in e
          ? String((e as { message: unknown }).message)
          : '创建会话失败';
      alert.show('失败', msg);
    } finally {
      setSubmitting(false);
    }
  }, [selectedChildId, selectedDeviceId, sessionTitle, router]);

  const renderChildStep = () => (
    <>
      <Text style={styles.stepTitle}>选择儿童</Text>
      <Text style={styles.stepHint}>请选择要进行 AI 对话的儿童</Text>
      {children.length === 0 ? (
        <View style={styles.noChildCard}>
          <Text style={styles.noChildEmoji}>👶</Text>
          <Text style={styles.noChildText}>还没有儿童档案</Text>
          <Text style={styles.noChildHint}>
            请先到「儿童管理」中创建至少一个儿童档案
          </Text>
          <TouchableOpacity
            style={styles.noChildBtn}
            onPress={() => router.push('/ChildManage')}
          >
            <Text style={styles.noChildBtnText}>去添加</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {children.map((c) => {
            const emoji = c.gender === 1 ? '👦' : c.gender === 2 ? '👧' : '🧒';
            return (
              <TouchableOpacity
                key={c.id}
                style={styles.row}
                onPress={() => handleSelectChild(c.id)}
                activeOpacity={0.75}
              >
                <View style={styles.rowAvatar}>
                  <Text style={styles.rowAvatarText}>{emoji}</Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{c.childName}</Text>
                  <Text style={styles.rowMeta}>
                    {c.gender === 1 ? '男' : c.gender === 2 ? '女' : '未知'}
                    {c.age !== undefined ? ` · ${c.age}岁` : ''}
                  </Text>
                </View>
                <Text style={styles.rowArrow}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </>
  );

  const renderDeviceStep = () => (
    <>
      <Text style={styles.stepTitle}>选择设备</Text>
      <Text style={styles.stepHint}>
        为「{selectedChild?.childName}」选择要使用的 AI 玩偶（必选）
      </Text>
      {childDevices.length === 0 ? (
        <View style={styles.noDeviceCard}>
          <Text style={styles.noDeviceEmoji}>📡</Text>
          <Text style={styles.noDeviceText}>
            「{selectedChild?.childName}」暂未绑定任何可用设备
          </Text>
          <Text style={styles.noDeviceHint}>
            请先到「设备管理」中绑定至少一个设备后再创建会话
          </Text>
          <TouchableOpacity
            style={styles.noDeviceBtn}
            onPress={() => router.push('/DeviceBind')}
          >
            <Text style={styles.noDeviceBtnText}>去绑定设备</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {childDevices.map((d) => {
            const emoji = DEVICE_TYPE_EMOJI[d.deviceType] || '📱';
            return (
              <TouchableOpacity
                key={d.id}
                style={styles.row}
                onPress={() => handleSelectDevice(d.id)}
                activeOpacity={0.75}
              >
                <View style={styles.rowAvatar}>
                  <Text style={styles.rowAvatarText}>{emoji}</Text>
                  <View
                    style={[
                      styles.onlineDot,
                      { backgroundColor: d.isOnline === 1 ? '#52C41A' : '#CCC' },
                    ]}
                  />
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{d.deviceName}</Text>
                  <Text style={styles.rowMeta}>
                    {d.isOnline === 1 ? '🟢 在线' : '⚫ 离线'}
                    {d.battery !== null && d.battery !== undefined
                      ? ` · ${d.battery}%`
                      : ''}
                  </Text>
                </View>
                <Text style={styles.rowArrow}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </>
  );

  const renderTitleStep = () => {
    const device = childDevices.find((d) => d.id === selectedDeviceId);
    const defaultTitle = device?.deviceName
      ? `与「${device.deviceName}」的对话`
      : `与「${selectedChild?.childName}」的对话`;
    return (
      <>
        <Text style={styles.stepTitle}>会话设置</Text>
        <Text style={styles.stepHint}>为新会话起个名字（可选）</Text>

        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>会话预览</Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewIcon}>
              {selectedChild?.gender === 1
                ? '👦'
                : selectedChild?.gender === 2
                ? '👧'
                : '🧒'}
            </Text>
            <View style={styles.previewInfo}>
              <Text style={styles.previewChild}>{selectedChild?.childName}</Text>
              {device ? (
                <Text style={styles.previewDevice}>
                  📱 {device.deviceName}
                  {device.isOnline === 1 ? ' · 在线' : ' · 离线'}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <Text style={styles.inputLabel}>会话名称（可选）</Text>
        <TextInput
          style={styles.titleInput}
          placeholder={defaultTitle}
          placeholderTextColor="#999"
          value={sessionTitle}
          onChangeText={setSessionTitle}
          maxLength={50}
        />
        <Text style={styles.charCount}>{sessionTitle.length}/50</Text>

        <TouchableOpacity
          style={[styles.createBtn, submitting && styles.createBtnDisabled]}
          onPress={handleCreate}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createBtnText}>开启新对话</Text>
          )}
        </TouchableOpacity>
      </>
    );
  };

  const headerTitle =
    step === 'child'
      ? '选择儿童'
      : step === 'device'
      ? '选择设备'
      : '创建会话';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (step === 'child') {
              router.back();
            } else if (step === 'device') {
              setStep('child');
            } else {
              setStep('device');
            }
          }}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.progress}>
        <View
          style={[styles.progressDot, step !== 'child' && styles.progressDotDone]}
        />
        <View
          style={[styles.progressLine, step !== 'child' && styles.progressLineDone]}
        />
        <View
          style={[
            styles.progressDot,
            step === 'device' && styles.progressDotActive,
            step === 'title' && styles.progressDotDone,
          ]}
        />
        <View
          style={[styles.progressLine, step === 'title' && styles.progressLineDone]}
        />
        <View
          style={[
            styles.progressDot,
            step === 'title' && styles.progressDotActive,
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 'child' && renderChildStep()}
        {step === 'device' && renderDeviceStep()}
        {step === 'title' && renderTitleStep()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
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
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
    width: 40,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#333' },
  placeholder: { width: 40 },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
  },
  progressDotActive: { backgroundColor: '#007AFF' },
  progressDotDone: { backgroundColor: '#52C41A' },
  progressLine: { flex: 1, height: 2, backgroundColor: '#E0E0E0' },
  progressLineDone: { backgroundColor: '#52C41A' },
  content: { padding: 16 },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
    marginBottom: 4,
  },
  stepHint: {
    fontSize: 13,
    color: '#999',
    marginBottom: 16,
    lineHeight: 18,
  },
  list: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  rowAvatar: {
    width: 44,
    height: 44,
    backgroundColor: '#F5F5F5',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    position: 'relative',
  },
  rowAvatarText: { fontSize: 22 },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#fff',
  },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: '#333' },
  rowMeta: { fontSize: 12, color: '#999', marginTop: 2 },
  rowArrow: { fontSize: 22, color: '#C7C7CC', fontWeight: '300' },
  noChildCard: {
    backgroundColor: '#FFF7E6',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  noChildEmoji: { fontSize: 36, marginBottom: 8 },
  noChildText: {
    fontSize: 14,
    color: '#FA8C16',
    fontWeight: '600',
    marginBottom: 4,
  },
  noChildHint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 12,
  },
  noChildBtn: {
    backgroundColor: '#FA8C16',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 16,
  },
  noChildBtnText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  noDeviceCard: {
    backgroundColor: '#FFF7E6',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  noDeviceEmoji: { fontSize: 36, marginBottom: 8 },
  noDeviceText: {
    fontSize: 14,
    color: '#FA8C16',
    fontWeight: '600',
    marginBottom: 4,
  },
  noDeviceHint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 18,
  },
  noDeviceBtn: {
    backgroundColor: '#FA8C16',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  noDeviceBtnText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  previewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  previewLabel: { fontSize: 11, color: '#999', marginBottom: 8 },
  previewRow: { flexDirection: 'row', alignItems: 'center' },
  previewIcon: { fontSize: 28, marginRight: 10 },
  previewInfo: { flex: 1 },
  previewChild: { fontSize: 15, fontWeight: '600', color: '#333' },
  previewDevice: { fontSize: 12, color: '#666', marginTop: 2 },
  inputLabel: { fontSize: 13, color: '#666', marginBottom: 6 },
  titleInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#333',
  },
  charCount: { fontSize: 11, color: '#999', textAlign: 'right', marginTop: 4 },
  createBtn: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#007AFF',
  },
  createBtnDisabled: { backgroundColor: '#A0CFFF' },
  createBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
