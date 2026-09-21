/**
 * 设备详情页
 *
 * 展示设备完整状态、信息和操作入口，支持设备名称编辑、设备ID复制、
 * 检查更新、重新配网、重启设备及三重确认解绑。
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Clipboard,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Card } from '@/components/common/card';
import { useDeviceStore } from '@/store/useDeviceStore';
import { toast } from '@/store/useToastStore';

// 设备信息行
interface InfoItem {
  label: string;
  value: string;
  editable?: boolean;
  copyable?: boolean;
}

// 重命名步骤
type RenameStep = 'idle' | 'editing';
// 解绑步骤
type UnbindStep = 'idle' | 'confirm' | 'typing_name' | 'typing_code';

export default function DeviceDetailScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';
  const currentDevice = useDeviceStore(state => state.currentDevice);
  const updateDevice = useDeviceStore(state => state.updateDevice);
  const unbindDevice = useDeviceStore(state => state.unbindDevice);
  // TODO: 接入 useDeviceStore.rebootDevice（store 暂未实现），先用 mock 占位
  const rebootDevice = useCallback(async (_id: number): Promise<boolean> => {
    console.log('执行重启', _id);
    return true;
  }, []);

  // 状态
  const [renameStep, setRenameStep] = useState<RenameStep>('idle');
  const [newName, setNewName] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<string | null>(null);
  const [unbindStep, setUnbindStep] = useState<UnbindStep>('idle');
  const [unbindNameInput, setUnbindNameInput] = useState('');
  const [unbindCode, setUnbindCode] = useState('');
  const isSubmitting = useDeviceStore((s) => s.isSubmitting);
  const [rebootStep, setRebootStep] = useState<'idle' | 'confirm' | 'rebooting'>('idle');
  const [rebooting, setRebooting] = useState(false);

  // Mock 设备数据（Store 没有数据时使用）
  const mockDevice = useMemo(() => ({
    id: 1,
    deviceName: '小智机器人',
    deviceSn: 'XIAOZHI-2026-ABC123',
    firmwareVersion: 'v1.2.5',
    hardwareModel: 'XZ-Pro-2026',
    bindTime: '2026-06-15',
    isOnline: true,
    batteryLevel: 78,
    networkType: 'wifi' as const,
    lastOnlineTime: '刚刚',
    hasUpdate: true,
  }), []);

  const device = currentDevice || mockDevice;
  const deviceName = device.deviceName || mockDevice.deviceName;
  const isOnline = (device as any).isOnline ?? mockDevice.isOnline;
  const batteryLevel = (device as any).batteryLevel ?? mockDevice.batteryLevel;
  const networkType = (device as any).networkType ?? mockDevice.networkType;
  const lastOnlineTime = (device as any).lastOnlineTime ?? mockDevice.lastOnlineTime;
  const hasUpdate = (device as any).hasUpdate ?? mockDevice.hasUpdate;

  // 计算剩余小时
  const remainingHours = useMemo(() => {
    if (batteryLevel <= 0) return 0;
    if (batteryLevel <= 20) return Math.round(batteryLevel * 0.3);
    return Math.round(batteryLevel * 0.5);
  }, [batteryLevel]);

  // 设备信息列表
  const infoItems: InfoItem[] = useMemo(() => [
    { label: '设备名称', value: deviceName, editable: true },
    { label: '设备ID', value: device.deviceSn || mockDevice.deviceSn, copyable: true },
    { label: '固件版本', value: (device as any).firmwareVersion || mockDevice.firmwareVersion },
    { label: '硬件型号', value: (device as any).hardwareModel || mockDevice.hardwareModel },
    { label: '绑定时间', value: (device as any).bindTime || mockDevice.bindTime },
  ], [device, deviceName]);

  // 状态指示
  const statusInfo = useMemo(() => {
    if (!isOnline) {
      return { color: '#CCCCCC', text: '离线', emoji: '⚪' };
    }
    if (batteryLevel <= 20) {
      return { color: theme?.theme.colors.warning ?? '#f59e0b', text: '低电量', emoji: '🟡' };
    }
    return { color: theme?.theme.colors.success ?? '#22c55e', text: '在线', emoji: '🟢' };
  }, [isOnline, batteryLevel, theme]);

  // 编辑设备名称
  const handleEditName = useCallback(() => {
    setNewName(deviceName);
    setRenameStep('editing');
  }, [deviceName]);

  const handleSaveName = useCallback(async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.warning('设备名称不能为空');
      return;
    }
    if (trimmed.length > 20) {
      toast.warning('设备名称不能超过20个字符');
      return;
    }
    if (trimmed === deviceName) {
      setRenameStep('idle');
      return;
    }
    setRenameStep('editing'); // keep modal open, rely on store isSubmitting for loading UI
    const ok = await updateDevice({
      id: (device as any).id || mockDevice.id,
      deviceName: trimmed,
    } as any);
    if (ok) {
      toast.success('设备名称已更新');
      setRenameStep('idle');
      setNewName('');
    } else {
      toast.error('保存失败，请重试');
    }
  }, [newName, deviceName, updateDevice, device]);

  const handleCancelRename = useCallback(() => {
    setRenameStep('idle');
    setNewName('');
  }, []);

  // 复制设备ID
  const handleCopy = useCallback((text: string, label: string) => {
    if (Platform.OS === 'web') {
      const nav = (globalThis as any).navigator;
      if (nav?.clipboard?.writeText) {
        nav.clipboard.writeText(text);
      }
      Alert.alert('已复制', `${label}已复制到剪贴板`);
    } else {
      try {
        Clipboard.setString(text);
        Alert.alert('已复制', `${label}已复制到剪贴板`);
      } catch {
        Alert.alert('复制失败', '请手动复制');
      }
    }
  }, []);

  // 返回上一页
  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile' as any);
  }, [router]);

  // 检查更新
  const handleCheckUpdate = useCallback(() => {
    setCheckingUpdate(true);
    setUpdateResult(null);
    setTimeout(() => {
      setCheckingUpdate(false);
      if (hasUpdate) {
        setUpdateResult('发现新版本 v1.3.0');
      } else {
        setUpdateResult('已是最新版本');
      }
    }, 1500);
  }, [hasUpdate]);

  // 重新配网：跳转到配网页
  const handleReconnect = useCallback(() => {
    toast.info('正在跳转配网页面...');
    router.push('/devices/bind' as any);
  }, [router]);

  // 重启设备
  const handleReboot = useCallback(() => {
    setRebootStep('confirm');
  }, []);

  const handleRebootConfirm = useCallback(async () => {
    setRebootStep('rebooting');
    setRebooting(true);
    try {
      const ok = await rebootDevice((device as any).id || mockDevice.id);
      if (ok) {
        toast.success('设备已重启');
        setRebootStep('idle');
      } else {
        const errMsg = useDeviceStore.getState().error || '';
        toast.error(errMsg || '重启指令发送失败，请重试');
        setRebootStep('idle');
      }
    } catch {
      toast.error('重启指令发送失败，请重试');
      setRebootStep('idle');
    } finally {
      setRebooting(false);
    }
  }, [rebootDevice, device]);

  const handleRebootCancel = useCallback(() => {
    setRebootStep('idle');
  }, []);

  // 解绑 - 第一重确认
  const handleUnbindPress = useCallback(() => {
    setUnbindStep('confirm');
  }, []);

  // 解绑 - 第二重确认（输入设备名称）
  const handleUnbindConfirm = useCallback(() => {
    setUnbindStep('typing_name');
  }, []);

  const handleUnbindNameSubmit = useCallback(() => {
    if (unbindNameInput.trim() !== deviceName) {
      toast.error('设备名称不匹配，请重新输入');
      return;
    }
    setUnbindStep('typing_code');
  }, [unbindNameInput, deviceName]);

  // 解绑 - 第三重确认（输入验证码）
  const handleUnbindCodeSubmit = useCallback(async () => {
    if (unbindCode.trim() !== '0000') {
      toast.error('验证码错误，请输入 0000');
      return;
    }
    const ok = await unbindDevice((device as any).id || mockDevice.id);
    if (ok) {
      toast.success('设备已解绑');
      setUnbindStep('idle');
      setUnbindNameInput('');
      setUnbindCode('');
      // 短暂延迟让 toast 可见，再跳转
      setTimeout(() => {
        router.replace('/(tabs)' as any);
      }, 1200);
    } else {
      const errMsg = useDeviceStore.getState().error || '';
      if (/网络|network|fetch|timeout/i.test(errMsg)) {
        toast.error('网络连接失败，请重试');
      } else if (/offline|离线/i.test(errMsg)) {
        toast.error('设备离线，请确保设备在线后重试');
      } else {
        toast.error('解绑失败，请重试');
      }
      setUnbindStep('idle');
      setUnbindNameInput('');
      setUnbindCode('');
    }
  }, [unbindCode, unbindDevice, device, router]);

  const handleUnbindCancel = useCallback(() => {
    setUnbindStep('idle');
    setUnbindNameInput('');
    setUnbindCode('');
  }, []);

  return (
    <SafeAreaView style={isDark ? darkStyles.container : styles.container} edges={['top']}>
      {/* 顶部导航 */}
      <View style={isDark ? darkStyles.header : styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={handleBack}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
        >
          <Text style={isDark ? darkStyles.backIcon : styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={isDark ? darkStyles.headerTitle : styles.headerTitle}>设备详情</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 设备状态大卡片 */}
        <Card style={styles.statusCard}>
          {/* 状态指示灯 + 名称 */}
          <View style={styles.statusHeader}>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
              <Text style={isDark ? darkStyles.statusText : styles.statusText}>{statusInfo.text}</Text>
            </View>
            <Text style={isDark ? darkStyles.deviceName : styles.deviceName}>{deviceName}</Text>
          </View>

          {/* 大号电量进度条 */}
          <View style={styles.batterySection}>
            <Text style={isDark ? darkStyles.batteryLabel : styles.batteryLabel}>电量</Text>
            <View style={isDark ? darkStyles.batteryBarLarge : styles.batteryBarLarge}>
              <View
                style={[
                  styles.batteryFillLarge,
                  {
                    width: `${batteryLevel}%`,
                    backgroundColor: batteryLevel <= 20
                      ? '#dc2626'
                      : batteryLevel <= 50
                      ? '#f59e0b'
                      : '#16a34a',
                  },
                ]}
              />
            </View>
            <View style={styles.batteryInfoRow}>
              <Text style={isDark ? darkStyles.batteryPercent : styles.batteryPercent}>{batteryLevel}%</Text>
              <Text style={isDark ? darkStyles.batteryRemaining : styles.batteryRemaining}>
                还可使用 {remainingHours} 小时
              </Text>
            </View>
          </View>

          {/* 网络连接 + 最后在线 */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>
                {networkType === 'wifi' ? '📶' : '📡'}
              </Text>
              <Text style={isDark ? darkStyles.metaText : styles.metaText}>
                {networkType === 'wifi' ? 'WiFi' : '蓝牙'} 已连接
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>🕐</Text>
              <Text style={isDark ? darkStyles.metaText : styles.metaText}>最后在线：{lastOnlineTime}</Text>
            </View>
          </View>
        </Card>

        {/* 设备信息列表 */}
        <View style={styles.section}>
          <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>设备信息</Text>
          <Card style={styles.infoCard} padding="small">
            {infoItems.map((item, index) => (
              <View
                key={item.label}
                style={[
                  styles.infoRow,
                  index < infoItems.length - 1 && (isDark ? darkStyles.infoRowBorder : styles.infoRowBorder),
                ]}
              >
                <Text style={isDark ? darkStyles.infoLabel : styles.infoLabel}>{item.label}</Text>
                <View style={styles.infoRight}>
                  <Text style={isDark ? darkStyles.infoValue : styles.infoValue} numberOfLines={1}>
                    {item.value}
                  </Text>
                  {item.editable && (
                    <TouchableOpacity
                      onPress={handleEditName}
                      style={styles.infoAction}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.infoActionText}>✏️</Text>
                    </TouchableOpacity>
                  )}
                  {item.copyable && (
                    <TouchableOpacity
                      onPress={() => handleCopy(item.value, item.label)}
                      style={styles.infoAction}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.infoActionText}>📋</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </Card>
        </View>

        {/* 设备操作区 */}
        <View style={styles.section}>
          <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>设备操作</Text>
          <Card style={styles.actionCard} padding="small">
            {/* 检查更新 */}
            <TouchableOpacity
              style={styles.actionItem}
              onPress={handleCheckUpdate}
              activeOpacity={0.7}
              disabled={checkingUpdate}
            >
              <View style={styles.actionItemLeft}>
                <Text style={styles.actionItemIcon}>🔄</Text>
                <Text style={isDark ? darkStyles.actionItemText : styles.actionItemText}>检查更新</Text>
                {hasUpdate && !checkingUpdate && (
                  <View style={styles.updateBadge}>
                    <Text style={styles.updateBadgeText}>新</Text>
                  </View>
                )}
              </View>
              {checkingUpdate ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <Text style={isDark ? darkStyles.actionItemArrow : styles.actionItemArrow}>›</Text>
              )}
            </TouchableOpacity>

            {/* 更新结果提示 */}
            {updateResult && (
              <View style={styles.updateResult}>
                <Text style={styles.updateResultText}>{updateResult}</Text>
              </View>
            )}

            {/* 重新配网 */}
            <TouchableOpacity
              style={styles.actionItem}
              onPress={handleReconnect}
              activeOpacity={0.7}
            >
              <View style={styles.actionItemLeft}>
                <Text style={styles.actionItemIcon}>📡</Text>
                <Text style={isDark ? darkStyles.actionItemText : styles.actionItemText}>重新配网</Text>
              </View>
              <Text style={isDark ? darkStyles.actionItemArrow : styles.actionItemArrow}>›</Text>
            </TouchableOpacity>
          </Card>
        </View>

        {/* 设备操作区 - 重启 */}
        <View style={styles.section}>
          <Card style={styles.actionCard} padding="small">
            <TouchableOpacity
              style={styles.actionItem}
              onPress={handleReboot}
              activeOpacity={0.7}
              disabled={rebooting || isSubmitting}
            >
              <View style={styles.actionItemLeft}>
                <Text style={styles.actionItemIcon}>🔌</Text>
                <Text style={isDark ? darkStyles.actionItemText : styles.actionItemText}>重启设备</Text>
              </View>
              {rebooting || isSubmitting ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <Text style={isDark ? darkStyles.actionItemArrow : styles.actionItemArrow}>›</Text>
              )}
            </TouchableOpacity>
          </Card>
        </View>

        {/* 危险操作区 */}
        <View style={styles.section}>
          <TouchableOpacity
            style={isDark ? darkStyles.unbindButton : styles.unbindButton}
            onPress={handleUnbindPress}
            activeOpacity={0.7}
          >
            <Text style={isDark ? darkStyles.unbindText : styles.unbindText}>🔴 解绑设备</Text>
          </TouchableOpacity>
        </View>

        {/* 底部安全距离 */}
        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* 编辑设备名称弹窗 */}
      <Modal
        visible={renameStep === 'editing'}
        transparent
        animationType="fade"
        onRequestClose={handleCancelRename}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleCancelRename}
          />
          <View style={isDark ? darkStyles.modalContent : styles.modalContent}>
            <Text style={isDark ? darkStyles.modalTitle : styles.modalTitle}>编辑设备名称</Text>
            <TextInput
              style={isDark ? darkStyles.modalInput : styles.modalInput}
              value={newName}
              onChangeText={(v) => {
                setNewName(v);
                // 到达上限时给出提示
                if (v.length > 20) {
                  toast.warning('设备名称不能超过20个字符');
                }
              }}
              placeholder="请输入设备名称"
              placeholderTextColor={isDark ? '#A1A1A1' : '#999999'}
              maxLength={20}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, isDark ? darkStyles.modalBtnCancel : styles.modalBtnCancel]}
                onPress={handleCancelRename}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={isDark ? darkStyles.modalBtnCancelText : styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnConfirm, isSubmitting && styles.modalBtnDisabled]}
                onPress={handleSaveName}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={isDark ? darkStyles.modalBtnConfirmText : styles.modalBtnConfirmText}>保存</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 解绑 - 第一重确认弹窗 */}
      <Modal
        visible={unbindStep === 'confirm'}
        transparent
        animationType="fade"
        onRequestClose={handleUnbindCancel}
      >
        <TouchableOpacity
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
          activeOpacity={1}
          onPress={handleUnbindCancel}
        >
          <View style={isDark ? darkStyles.modalContent : styles.modalContent}>
            <Text style={isDark ? darkStyles.modalTitle : styles.modalTitle}>确定要解绑吗？</Text>
            <Text style={isDark ? darkStyles.modalDesc : styles.modalDesc}>
              解绑后小智将无法正常使用，相关数据也会丢失。
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, isDark ? darkStyles.modalBtnCancel : styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
              >
                <Text style={isDark ? darkStyles.modalBtnCancelText : styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnDanger]}
                onPress={handleUnbindConfirm}
                activeOpacity={0.7}
              >
                <Text style={isDark ? darkStyles.modalBtnDangerText : styles.modalBtnDangerText}>继续</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 解绑 - 第二重确认（输入设备名称） */}
      <Modal
        visible={unbindStep === 'typing_name'}
        transparent
        animationType="fade"
        onRequestClose={handleUnbindCancel}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleUnbindCancel}
          />
          <View style={isDark ? darkStyles.modalContent : styles.modalContent}>
            <Text style={isDark ? darkStyles.modalTitle : styles.modalTitle}>请输入设备名称</Text>
            <Text style={isDark ? darkStyles.modalDesc : styles.modalDesc}>
              请输入 "{deviceName}" 以确认解绑
            </Text>
            <TextInput
              style={isDark ? darkStyles.modalInput : styles.modalInput}
              value={unbindNameInput}
              onChangeText={setUnbindNameInput}
              placeholder="请输入设备名称"
              placeholderTextColor={isDark ? '#A1A1A1' : '#999999'}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, isDark ? darkStyles.modalBtnCancel : styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={isDark ? darkStyles.modalBtnCancelText : styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnDanger, isSubmitting && styles.modalBtnDisabled]}
                onPress={handleUnbindNameSubmit}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={isDark ? darkStyles.modalBtnDangerText : styles.modalBtnDangerText}>下一步</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 解绑 - 第三重确认（输入验证码） */}
      <Modal
        visible={unbindStep === 'typing_code'}
        transparent
        animationType="fade"
        onRequestClose={handleUnbindCancel}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleUnbindCancel}
          />
          <View style={isDark ? darkStyles.modalContent : styles.modalContent}>
            <Text style={isDark ? darkStyles.modalTitle : styles.modalTitle}>请输入验证码</Text>
            <Text style={isDark ? darkStyles.modalDesc : styles.modalDesc}>
              验证码已发送，请输入 0000 完成解绑
            </Text>
            <TextInput
              style={isDark ? darkStyles.modalInput : styles.modalInput}
              value={unbindCode}
              onChangeText={setUnbindCode}
              placeholder="请输入验证码"
              placeholderTextColor={isDark ? '#A1A1A1' : '#999999'}
              keyboardType="number-pad"
              maxLength={4}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, isDark ? darkStyles.modalBtnCancel : styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={isDark ? darkStyles.modalBtnCancelText : styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnDanger, isSubmitting && styles.modalBtnDisabled]}
                onPress={handleUnbindCodeSubmit}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={isDark ? darkStyles.modalBtnDangerText : styles.modalBtnDangerText}>确认解绑</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 重启 - 确认弹窗 */}
      <Modal
        visible={rebootStep === 'confirm'}
        transparent
        animationType="fade"
        onRequestClose={handleRebootCancel}
      >
        <TouchableOpacity
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
          activeOpacity={1}
          onPress={handleRebootCancel}
        >
          <View style={isDark ? darkStyles.modalContent : styles.modalContent}>
            <Text style={isDark ? darkStyles.modalTitle : styles.modalTitle}>重启设备</Text>
            <Text style={isDark ? darkStyles.modalDesc : styles.modalDesc}>
              确定要重启小智吗？{'\n'}重启期间设备将暂时离线。
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, isDark ? darkStyles.modalBtnCancel : styles.modalBtnCancel]}
                onPress={handleRebootCancel}
                activeOpacity={0.7}
              >
                <Text style={isDark ? darkStyles.modalBtnCancelText : styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnConfirm]}
                onPress={handleRebootConfirm}
                activeOpacity={0.7}
              >
                <Text style={isDark ? darkStyles.modalBtnConfirmText : styles.modalBtnConfirmText}>确认重启</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 重启 - 进行中弹窗 */}
      <Modal
        visible={rebootStep === 'rebooting'}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <TouchableOpacity
          style={isDark ? darkStyles.modalOverlay : styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {}}
        >
          <View style={[isDark ? darkStyles.modalContent : styles.modalContent, styles.rebootModalContent]}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={[isDark ? darkStyles.modalTitle : styles.modalTitle, { marginTop: 16 }]}>正在重启设备...</Text>
            <Text style={isDark ? darkStyles.modalDesc : styles.modalDesc}>请稍候，约需 30 秒</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// 深色模式样式
const darkStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1E1E1E',
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  backIcon: {
    fontSize: 24,
    color: '#F1F1F1',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#F1F1F1',
  },
  statusText: {
    fontSize: 14,
    color: '#A1A1A1',
  },
  deviceName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#F1F1F1',
  },
  batteryLabel: {
    fontSize: 13,
    color: '#A1A1A1',
    marginBottom: 8,
  },
  batteryBarLarge: {
    height: 12,
    backgroundColor: '#333333',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  batteryPercent: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F1F1F1',
  },
  batteryRemaining: {
    fontSize: 13,
    color: '#A1A1A1',
  },
  metaText: {
    fontSize: 13,
    color: '#A1A1A1',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A1A1A1',
    marginBottom: 8,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  infoLabel: {
    fontSize: 15,
    color: '#F1F1F1',
  },
  infoValue: {
    fontSize: 14,
    color: '#A1A1A1',
    maxWidth: 180,
  },
  actionItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  actionItemText: {
    fontSize: 15,
    color: '#F1F1F1',
  },
  actionItemArrow: {
    fontSize: 20,
    color: '#A1A1A1',
  },
  unbindButton: {
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
  },
  unbindText: {
    fontSize: 15,
    color: '#EF5350',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#F1F1F1',
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    color: '#A1A1A1',
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    backgroundColor: '#121212',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#F1F1F1',
    borderWidth: 1,
    borderColor: '#333333',
    marginBottom: 20,
  },
  modalBtnCancel: {
    backgroundColor: '#121212',
  },
  modalBtnCancelText: {
    fontSize: 15,
    color: '#F1F1F1',
    fontWeight: '500',
  },
  modalBtnConfirmText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalBtnDangerText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#1a1a1a',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  headerRight: {
    width: 40,
  },

  // 滚动区
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },

  // 设备状态卡片
  statusCard: {
    padding: 20,
  },
  statusHeader: {
    marginBottom: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#666666',
  },
  deviceName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
  },

  // 电量
  batterySection: {
    marginBottom: 20,
  },
  batteryLabel: {
    fontSize: 13,
    color: '#666666',
    marginBottom: 8,
  },
  batteryBarLarge: {
    height: 12,
    backgroundColor: '#e5e5e5',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  batteryFillLarge: {
    height: '100%',
    borderRadius: 6,
  },
  batteryInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  batteryPercent: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  batteryRemaining: {
    fontSize: 13,
    color: '#666666',
  },

  // 连接状态
  metaRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#666666',
  },

  // 区块
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 8,
  },

  // 设备信息
  infoCard: {
    padding: 0,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  infoLabel: {
    fontSize: 15,
    color: '#1a1a1a',
  },
  infoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
    marginLeft: 12,
  },
  infoValue: {
    fontSize: 14,
    color: '#666666',
    maxWidth: 180,
  },
  infoAction: {
    marginLeft: 8,
    padding: 4,
  },
  infoActionText: {
    fontSize: 16,
  },

  // 操作区
  actionCard: {
    padding: 0,
    overflow: 'hidden',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  actionItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  actionItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionItemIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  actionItemText: {
    fontSize: 15,
    color: '#1a1a1a',
  },
  actionItemArrow: {
    fontSize: 20,
    color: '#666666',
  },
  updateBadge: {
    backgroundColor: '#FF4D4F',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  updateBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  updateResult: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    backgroundColor: '#FFF8F0',
  },
  updateResultText: {
    fontSize: 13,
    color: '#FF8C42',
  },

  // 解绑
  unbindButton: {
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  unbindText: {
    fontSize: 15,
    color: '#FF4D4F',
    fontWeight: '600',
  },

  bottomSpace: {
    height: 40,
  },

  // 弹窗
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalOverlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
  },
  rebootModalContent: {
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: {
    backgroundColor: '#f5f5f5',
  },
  modalBtnCancelText: {
    fontSize: 15,
    color: '#1a1a1a',
    fontWeight: '500',
  },
  modalBtnConfirm: {
    backgroundColor: '#2563eb',
  },
  modalBtnDisabled: {
    opacity: 0.6,
  },
  modalBtnConfirmText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalBtnDanger: {
    backgroundColor: '#FF4D4F',
  },
  modalBtnDangerText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export { DeviceDetailScreen };
