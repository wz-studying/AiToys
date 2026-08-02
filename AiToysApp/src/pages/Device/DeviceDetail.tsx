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
import { theme } from '../../theme';
import { Card } from '@/components/common/Card';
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
      return { color: theme.colors.warning, text: '低电量', emoji: '🟡' };
    }
    return { color: theme.colors.success, text: '在线', emoji: '🟢' };
  }, [isOnline, batteryLevel]);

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
    router.push('/devices/bind');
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
        router.replace('/(tabs)');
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

  // 渲染信息行
  const renderInfoItem = (item: InfoItem, index: number) => (
    <View
      key={item.label}
      style={[
        styles.infoRow,
        index < infoItems.length - 1 && styles.infoRowBorder,
      ]}
    >
      <Text style={styles.infoLabel}>{item.label}</Text>
      <View style={styles.infoRight}>
        <Text style={styles.infoValue} numberOfLines={1}>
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
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={handleBack}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设备详情</Text>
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
              <Text style={styles.statusText}>{statusInfo.text}</Text>
            </View>
            <Text style={styles.deviceName}>{deviceName}</Text>
          </View>

          {/* 大号电量进度条 */}
          <View style={styles.batterySection}>
            <Text style={styles.batteryLabel}>电量</Text>
            <View style={styles.batteryBarLarge}>
              <View
                style={[
                  styles.batteryFillLarge,
                  {
                    width: `${batteryLevel}%`,
                    backgroundColor: batteryLevel <= 20
                      ? theme.colors.danger
                      : batteryLevel <= 50
                      ? theme.colors.warning
                      : theme.colors.success,
                  },
                ]}
              />
            </View>
            <View style={styles.batteryInfoRow}>
              <Text style={styles.batteryPercent}>{batteryLevel}%</Text>
              <Text style={styles.batteryRemaining}>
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
              <Text style={styles.metaText}>
                {networkType === 'wifi' ? 'WiFi' : '蓝牙'} 已连接
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>🕐</Text>
              <Text style={styles.metaText}>最后在线：{lastOnlineTime}</Text>
            </View>
          </View>
        </Card>

        {/* 设备信息列表 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>设备信息</Text>
          <Card style={styles.infoCard} padding="small">
            {infoItems.map(renderInfoItem)}
          </Card>
        </View>

        {/* 设备操作区 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>设备操作</Text>
          <Card style={styles.actionCard} padding="small">
            {/* 检查更新 */}
            <TouchableOpacity
              style={[styles.actionItem, styles.actionItemBorder]}
              onPress={handleCheckUpdate}
              activeOpacity={0.7}
              disabled={checkingUpdate}
            >
              <View style={styles.actionItemLeft}>
                <Text style={styles.actionItemIcon}>🔄</Text>
                <Text style={styles.actionItemText}>检查更新</Text>
                {hasUpdate && !checkingUpdate && (
                  <View style={styles.updateBadge}>
                    <Text style={styles.updateBadgeText}>新</Text>
                  </View>
                )}
              </View>
              {checkingUpdate ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Text style={styles.actionItemArrow}>›</Text>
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
                <Text style={styles.actionItemText}>重新配网</Text>
              </View>
              <Text style={styles.actionItemArrow}>›</Text>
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
                <Text style={styles.actionItemText}>重启设备</Text>
              </View>
              {rebooting || isSubmitting ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Text style={styles.actionItemArrow}>›</Text>
              )}
            </TouchableOpacity>
          </Card>
        </View>

        {/* 危险操作区 */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.unbindButton}
            onPress={handleUnbindPress}
            activeOpacity={0.7}
          >
            <Text style={styles.unbindText}>🔴 解绑设备</Text>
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
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleCancelRename}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>编辑设备名称</Text>
            <TextInput
              style={styles.modalInput}
              value={newName}
              onChangeText={(v) => {
                setNewName(v);
                // 到达上限时给出提示
                if (v.length > 20) {
                  toast.warning('设备名称不能超过20个字符');
                }
              }}
              placeholder="请输入设备名称"
              placeholderTextColor={theme.colors.textSecondary}
              maxLength={20}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={handleCancelRename}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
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
                  <Text style={styles.modalBtnConfirmText}>保存</Text>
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
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleUnbindCancel}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>确定要解绑吗？</Text>
            <Text style={styles.modalDesc}>
              解绑后小智将无法正常使用，相关数据也会丢失。
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnDanger]}
                onPress={handleUnbindConfirm}
                activeOpacity={0.7}
              >
                <Text style={styles.modalBtnDangerText}>继续</Text>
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
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleUnbindCancel}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>请输入设备名称</Text>
            <Text style={styles.modalDesc}>
              请输入 "{deviceName}" 以确认解绑
            </Text>
            <TextInput
              style={styles.modalInput}
              value={unbindNameInput}
              onChangeText={setUnbindNameInput}
              placeholder="请输入设备名称"
              placeholderTextColor={theme.colors.textSecondary}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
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
                  <Text style={styles.modalBtnDangerText}>下一步</Text>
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
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalOverlayBackdrop}
            activeOpacity={1}
            onPress={handleUnbindCancel}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>请输入验证码</Text>
            <Text style={styles.modalDesc}>
              验证码已发送，请输入 0000 完成解绑
            </Text>
            <TextInput
              style={styles.modalInput}
              value={unbindCode}
              onChangeText={setUnbindCode}
              placeholder="请输入验证码"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="number-pad"
              maxLength={4}
              autoFocus
              editable={!isSubmitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={handleUnbindCancel}
                activeOpacity={0.7}
                disabled={isSubmitting}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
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
                  <Text style={styles.modalBtnDangerText}>确认解绑</Text>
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
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleRebootCancel}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>重启设备</Text>
            <Text style={styles.modalDesc}>
              确定要重启小智吗？{'\n'}重启期间设备将暂时离线。
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={handleRebootCancel}
                activeOpacity={0.7}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnConfirm]}
                onPress={handleRebootConfirm}
                activeOpacity={0.7}
              >
                <Text style={styles.modalBtnConfirmText}>确认重启</Text>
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
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {}}
        >
          <View style={[styles.modalContent, styles.rebootModalContent]}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.modalTitle, { marginTop: 16 }]}>正在重启设备...</Text>
            <Text style={styles.modalDesc}>请稍候，约需 30 秒</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: theme.colors.text,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.colors.text,
  },
  headerRight: {
    width: 40,
  },

  // 滚动区
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },

  // 设备状态卡片
  statusCard: {
    padding: theme.spacing.lg,
  },
  statusHeader: {
    marginBottom: theme.spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: theme.spacing.sm,
  },
  statusText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  deviceName: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.text,
  },

  // 电量
  batterySection: {
    marginBottom: theme.spacing.lg,
  },
  batteryLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  batteryBarLarge: {
    height: 12,
    backgroundColor: theme.colors.border,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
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
    color: theme.colors.text,
  },
  batteryRemaining: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // 连接状态
  metaRow: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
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
    color: theme.colors.textSecondary,
  },

  // 区块
  section: {
    marginTop: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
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
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    fontSize: 15,
    color: theme.colors.text,
  },
  infoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
    marginLeft: theme.spacing.md,
  },
  infoValue: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    maxWidth: 180,
  },
  infoAction: {
    marginLeft: theme.spacing.sm,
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
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  actionItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  actionItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionItemIcon: {
    fontSize: 20,
    marginRight: theme.spacing.md,
  },
  actionItemText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  actionItemArrow: {
    fontSize: 20,
    color: theme.colors.textSecondary,
  },
  updateBadge: {
    backgroundColor: theme.colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: theme.spacing.sm,
  },
  updateBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  updateResult: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.highlight,
  },
  updateResultText: {
    fontSize: 13,
    color: theme.colors.primary,
  },

  // 解绑
  unbindButton: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.medium,
  },
  unbindText: {
    fontSize: 15,
    color: theme.colors.danger,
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
    paddingHorizontal: theme.spacing.lg,
  },
  modalOverlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.lg,
  },
  rebootModalContent: {
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  modalDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  modalInput: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.small,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 15,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: theme.borderRadius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: {
    backgroundColor: theme.colors.background,
  },
  modalBtnCancelText: {
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: '500',
  },
  modalBtnConfirm: {
    backgroundColor: theme.colors.primary,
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
    backgroundColor: theme.colors.danger,
  },
  modalBtnDangerText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
