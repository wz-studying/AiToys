/**
 * 小智的家Tab页面
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card, StatusBadge } from '../../components/common';
import { useDeviceStore } from '../../store/useDeviceStore';
import { useSettingStore } from '../../store/useSettingStore';
import { useHabitStore } from '../../store/useHabitStore';
import type { AIPersonality } from '../../types/state.types';

// 性格配置
const PERSONALITY_OPTIONS: {
  type: AIPersonality;
  icon: string;
  name: string;
  description: string;
}[] = [
  {
    type: 'scholar',
    icon: '🎓',
    name: '博学哥哥',
    description: '爱讲知识',
  },
  {
    type: 'funny',
    icon: '😄',
    name: '搞笑伙伴',
    description: '爱开玩笑',
  },
  {
    type: 'gentle',
    icon: '🌸',
    name: '温柔姐姐',
    description: '爱安慰人',
  },
];

// Mock 勋章数据
interface Medal {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlocked: boolean;
  unlockedDate?: string;
  condition: string;
}

const MOCK_MEDALS: Medal[] = [
  {
    id: '1',
    name: '初次打卡',
    icon: '🌟',
    description: '完成第一个习惯打卡',
    unlocked: true,
    unlockedDate: '2026-07-01',
    condition: '完成任意一个习惯打卡',
  },
  {
    id: '2',
    name: '连续7天',
    icon: '🔥',
    description: '连续7天完成所有习惯',
    unlocked: true,
    unlockedDate: '2026-07-07',
    condition: '连续7天完成所有习惯',
  },
  {
    id: '3',
    name: '早起达人',
    icon: '🌅',
    description: '连续早起打卡5天',
    unlocked: true,
    unlockedDate: '2026-07-15',
    condition: '早起习惯连续5天完成',
  },
  {
    id: '4',
    name: '阅读小王子',
    icon: '📚',
    description: '完成10次阅读打卡',
    unlocked: false,
    condition: '完成10次阅读习惯打卡',
  },
  {
    id: '5',
    name: '连续21天',
    icon: '💎',
    description: '养成一个习惯坚持21天',
    unlocked: false,
    condition: '任意习惯连续21天完成',
  },
  {
    id: '6',
    name: '全勤勋章',
    icon: '🏆',
    description: '本月30天全勤',
    unlocked: false,
    condition: '当月所有天数都完成习惯',
  },
  {
    id: '7',
    name: '运动健将',
    icon: '🏃',
    description: '完成20次运动打卡',
    unlocked: false,
    condition: '完成20次运动习惯打卡',
  },
  {
    id: '8',
    name: '时间管理大师',
    icon: '⏰',
    description: '所有习惯准时完成30次',
    unlocked: false,
    condition: '30次准时完成所有习惯',
  },
];

// 设备设置项
const DEVICE_SETTINGS = [
  { id: 'update', icon: '✨', title: '让小智变得更聪明', subtitle: '检查更新', showBadge: true },
  { id: 'reconnect', icon: '🔄', title: '重新连接小智', subtitle: '重新配网', showBadge: false },
  { id: 'help', icon: '📖', title: '帮助中心', subtitle: '', showBadge: false },
  { id: 'about', icon: 'ℹ️', title: '关于我们', subtitle: '', showBadge: false },
];

// Mock 固件版本
const FIRMWARE_VERSION = 'v1.2.5';
const HAS_UPDATE = true; // 模拟有更新

// 开启 LayoutAnimation
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HomeTab() {
  const insets = useSafeAreaInsets();

  // State
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const [selectedMedal, setSelectedMedal] = useState<Medal | null>(null);

  // Device Store
  const currentDevice = useDeviceStore(state => state.currentDevice);

  // Setting Store
  const aiPersonality = useSettingStore(state => state.aiPersonality);
  const voiceEnabled = useSettingStore(state => state.voiceEnabled);
  const voiceRecorded = useSettingStore(state => state.voiceRecorded);
  const setPersonality = useSettingStore(state => state.setPersonality);
  const setVoiceEnabled = useSettingStore(state => state.setVoiceEnabled);

  // Habit Store - 计算连续打卡天数
  const habits = useHabitStore(state => state.habits);
  const habitDays = useMemo(() => {
    // 模拟计算连续打卡天数
    return habits.length > 0 ? habits.reduce((acc, h) => acc + (h.totalDays || 0), 0) : 7;
  }, [habits]);

  // 设备状态计算
  const deviceStatus = useMemo(() => {
    if (!currentDevice) {
      return { isOnline: false, batteryLevel: 0, statusText: '休息中', statusType: 'info' as const };
    }

    const isOnline = currentDevice.isOnline ?? true;
    const battery = currentDevice.batteryLevel ?? 85;

    if (!isOnline) {
      return { isOnline: false, batteryLevel: battery, statusText: '休息中', statusType: 'info' as const };
    }

    if (battery <= 20) {
      return { isOnline: true, batteryLevel: battery, statusText: '有点困了', statusType: 'warning' as const };
    }

    return { isOnline: true, batteryLevel: battery, statusText: '精神饱满', statusType: 'success' as const };
  }, [currentDevice]);

  // 估算剩余电量可使用小时数
  const remainingHours = useMemo(() => {
    const battery = deviceStatus.batteryLevel;
    if (battery <= 0) return 0;
    if (battery <= 20) return Math.round(battery * 0.3);
    return Math.round(battery * 0.5);
  }, [deviceStatus.batteryLevel]);

  // 语音状态文案
  const voiceStatusText = useMemo(() => {
    if (!voiceRecorded) {
      return '还没有录制声音，试试吧！';
    }
    if (!voiceEnabled) {
      return '已录制，小智正在学习...';
    }
    return '小智已经学会你的声音了！';
  }, [voiceRecorded, voiceEnabled]);

  // 点击设备卡片
  const handleDevicePress = useCallback(() => {
    console.log('跳转设备详情页');
  }, []);

  // 切换性格
  const handlePersonalitySelect = useCallback((type: AIPersonality) => {
    setPersonality(type);
    const personality = PERSONALITY_OPTIONS.find(p => p.type === type);
    Alert.alert('', `小智的性格已更新为${personality?.name}！`);
  }, [setPersonality]);

  // 跳转录音页
  const handleVoiceRecord = useCallback(() => {
    console.log('跳转语音设置页');
  }, []);

  // 切换语音开关
  const handleVoiceToggle = useCallback((value: boolean) => {
    setVoiceEnabled(value);
    console.log('语音模仿已', value ? '启用' : '禁用');
  }, [setVoiceEnabled]);

  // 展开/收起设备设置
  const toggleSettings = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSettingsExpanded(prev => !prev);
  }, []);

  // 点击设备设置项
  const handleSettingPress = useCallback((id: string) => {
    switch (id) {
      case 'update':
        console.log('检查更新');
        break;
      case 'reconnect':
        console.log('跳转配网引导');
        break;
      case 'help':
        console.log('跳转帮助中心');
        break;
      case 'about':
        console.log('跳转关于页面');
        break;
      case 'unbind':
        Alert.alert(
          '确定要解绑设备吗？',
          '解绑后小智将无法正常使用。',
          [
            { text: '取消', style: 'cancel' },
            {
              text: '确定解绑',
              style: 'destructive',
              onPress: () => console.log('执行解绑'),
            },
          ]
        );
        break;
    }
  }, []);

  // 点击勋章
  const handleMedalPress = useCallback((medal: Medal) => {
    if (medal.unlocked) {
      setSelectedMedal(medal);
    }
  }, []);

  // 关闭勋章弹窗
  const closeMedalModal = useCallback(() => {
    setSelectedMedal(null);
  }, []);

  // 设备名称（默认）
  const deviceName = currentDevice?.deviceName || '小智机器人';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部标题 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🏠 小智的家</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 小智形象卡片 */}
        <TouchableOpacity activeOpacity={0.9} onPress={handleDevicePress}>
          <Card style={styles.deviceCard}>
            <View style={styles.deviceCardContent}>
              {/* 左侧 - 形象 */}
              <View style={styles.deviceLeft}>
                <Text style={styles.deviceAvatar}>🤖</Text>
                <Text style={styles.deviceName} numberOfLines={1}>
                  {deviceName}
                </Text>
              </View>

              {/* 右侧 - 状态 */}
              <View style={styles.deviceRight}>
                <View style={styles.statusBadge}>
                  <StatusBadge
                    type={deviceStatus.statusType}
                    text={deviceStatus.statusText}
                  />
                </View>

                {/* 电量进度条 */}
                <View style={styles.batteryContainer}>
                  <View style={styles.batteryBar}>
                    <View
                      style={[
                        styles.batteryFill,
                        {
                          width: `${deviceStatus.batteryLevel}%`,
                          backgroundColor: deviceStatus.batteryLevel <= 20
                            ? theme.colors.warning
                            : theme.colors.success,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.batteryText}>
                    电量还可以陪伴 {remainingHours} 小时
                  </Text>
                </View>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* AI性格设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎭 小智的性格</Text>
          <View style={styles.personalityRow}>
            {PERSONALITY_OPTIONS.map((option) => {
              const isSelected = aiPersonality === option.type;
              return (
                <TouchableOpacity
                  key={option.type}
                  style={[
                    styles.personalityCard,
                    isSelected && styles.personalityCardSelected,
                  ]}
                  onPress={() => handlePersonalitySelect(option.type)}
                  activeOpacity={0.8}
                >
                  {isSelected && (
                    <View style={styles.selectedBadge}>
                      <Text style={styles.selectedBadgeText}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.personalityIcon}>{option.icon}</Text>
                  <Text style={[
                    styles.personalityName,
                    isSelected && styles.personalityNameSelected,
                  ]}>
                    {option.name}
                  </Text>
                  <Text style={styles.personalityDesc}>{option.description}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 语音设置入口 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎤 让小智用你的声音说话</Text>
          <Card style={styles.voiceCard}>
            <Text style={styles.voiceDescription}>
              录一段语音，小智会模仿你的声音跟孩子聊天
            </Text>

            {/* 状态文案 */}
            <View style={styles.voiceStatus}>
              <Text style={[
                styles.voiceStatusText,
                voiceEnabled && styles.voiceStatusActive,
              ]}>
                {voiceStatusText}
              </Text>
            </View>

            {/* 开关和按钮 */}
            <View style={styles.voiceActions}>
              <View style={styles.voiceToggle}>
                <Text style={styles.voiceToggleLabel}>启用语音模仿</Text>
                <Switch
                  value={voiceEnabled}
                  onValueChange={handleVoiceToggle}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.primaryLight,
                  }}
                  thumbColor={voiceEnabled ? theme.colors.primary : '#f4f3f4'}
                  disabled={!voiceRecorded}
                />
              </View>

              <TouchableOpacity
                style={styles.recordButton}
                onPress={handleVoiceRecord}
                activeOpacity={0.8}
              >
                <Text style={styles.recordButtonText}>🎙️ 开始录音</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </View>

        {/* 成长勋章墙 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏅 本月成长记录</Text>
          <Card style={styles.medalCard}>
            {/* 坚持天数 */}
            <View style={styles.streakContainer}>
              <Text style={styles.streakNumber}>{habitDays}</Text>
              <Text style={styles.streakLabel}>坚持了 天</Text>
            </View>

            {/* 勋章网格 */}
            <View style={styles.medalGrid}>
              {MOCK_MEDALS.map((medal) => (
                <TouchableOpacity
                  key={medal.id}
                  style={[
                    styles.medalItem,
                    !medal.unlocked && styles.medalItemLocked,
                  ]}
                  onPress={() => handleMedalPress(medal)}
                  disabled={!medal.unlocked}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.medalIcon,
                    !medal.unlocked && styles.medalIconLocked,
                  ]}>
                    {medal.unlocked ? medal.icon : '🔒'}
                  </Text>
                  <Text style={[
                    styles.medalName,
                    !medal.unlocked && styles.medalNameLocked,
                  ]} numberOfLines={1}>
                    {medal.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        </View>

        {/* 设备设置（折叠面板） */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.settingsHeader}
            onPress={toggleSettings}
            activeOpacity={0.8}
          >
            <Text style={styles.settingsHeaderText}>⚙️ 设备设置</Text>
            <Text style={styles.settingsArrow}>{settingsExpanded ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {settingsExpanded && (
            <Card style={styles.settingsCard}>
              {/* 设置项 */}
              {DEVICE_SETTINGS.map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.settingItem,
                    index < DEVICE_SETTINGS.length - 1 && styles.settingItemBorder,
                  ]}
                  onPress={() => handleSettingPress(item.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.settingIcon}>{item.icon}</Text>
                  <View style={styles.settingContent}>
                    <View style={styles.settingTitleRow}>
                      <Text style={styles.settingTitle}>{item.title}</Text>
                      {item.showBadge && HAS_UPDATE && (
                        <View style={styles.updateBadge}>
                          <Text style={styles.updateBadgeText}>更新</Text>
                        </View>
                      )}
                    </View>
                    {item.subtitle && (
                      <Text style={styles.settingSubtitle}>{item.subtitle}</Text>
                    )}
                    {item.id === 'update' && (
                      <Text style={styles.settingVersion}>当前版本 {FIRMWARE_VERSION}</Text>
                    )}
                  </View>
                  <Text style={styles.settingArrow}>›</Text>
                </TouchableOpacity>
              ))}

              {/* 解绑设备 */}
              <TouchableOpacity
                style={styles.unbindItem}
                onPress={() => handleSettingPress('unbind')}
                activeOpacity={0.7}
              >
                <Text style={styles.unbindText}>🔴 解绑设备</Text>
              </TouchableOpacity>
            </Card>
          )}
        </View>

        {/* 底部安全距离 */}
        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* 勋章详情弹窗 */}
      <Modal
        visible={selectedMedal !== null}
        transparent
        animationType="fade"
        onRequestClose={closeMedalModal}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeMedalModal}
        >
          <View style={styles.modalContent}>
            {selectedMedal && (
              <>
                <Text style={styles.modalIcon}>{selectedMedal.icon}</Text>
                <Text style={styles.modalTitle}>{selectedMedal.name}</Text>
                <Text style={styles.modalDate}>
                  解锁日期：{selectedMedal.unlockedDate}
                </Text>
                <View style={styles.modalCondition}>
                  <Text style={styles.modalConditionLabel}>获得条件</Text>
                  <Text style={styles.modalConditionText}>{selectedMedal.condition}</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={closeMedalModal}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalButtonText}>知道了</Text>
                </TouchableOpacity>
              </>
            )}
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

  // 顶部标题
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.primary,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },

  // 设备卡片
  deviceCard: {
    padding: theme.spacing.lg,
  },
  deviceCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deviceLeft: {
    alignItems: 'center',
    marginRight: theme.spacing.lg,
  },
  deviceAvatar: {
    fontSize: 72,
    marginBottom: theme.spacing.sm,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  deviceRight: {
    flex: 1,
  },
  statusBadge: {
    marginBottom: theme.spacing.md,
  },
  batteryContainer: {
    marginTop: theme.spacing.sm,
  },
  batteryBar: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  batteryFill: {
    height: '100%',
    borderRadius: 4,
  },
  batteryText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 6,
  },

  // 区块样式
  section: {
    marginTop: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },

  // 性格卡片
  personalityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  personalityCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.medium,
    borderWidth: 2,
    borderColor: 'transparent',
    marginHorizontal: 4,
  },
  personalityCardSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.highlight,
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  personalityIcon: {
    fontSize: 40,
    marginBottom: theme.spacing.sm,
  },
  personalityName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  personalityNameSelected: {
    color: theme.colors.primary,
  },
  personalityDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  // 语音设置卡片
  voiceCard: {
    padding: theme.spacing.lg,
  },
  voiceDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  voiceStatus: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.small,
    marginBottom: theme.spacing.lg,
  },
  voiceStatusText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  voiceStatusActive: {
    color: theme.colors.primary,
    fontWeight: '500',
  },
  voiceActions: {
    gap: theme.spacing.md,
  },
  voiceToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voiceToggleLabel: {
    fontSize: 15,
    color: theme.colors.text,
  },
  recordButton: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // 勋章墙
  medalCard: {
    padding: theme.spacing.lg,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: '800',
    color: theme.colors.primary,
    marginRight: 8,
  },
  streakLabel: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  medalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  medalItem: {
    width: '25%',
    paddingHorizontal: 8,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  medalItemLocked: {
    opacity: 0.5,
  },
  medalIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
  medalIconLocked: {
    opacity: 0.6,
  },
  medalName: {
    fontSize: 12,
    color: theme.colors.text,
    textAlign: 'center',
  },
  medalNameLocked: {
    color: theme.colors.textSecondary,
  },

  // 设备设置
  settingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  settingsHeaderText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  settingsArrow: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  settingsCard: {
    padding: 0,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: theme.spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  settingTitle: {
    fontSize: 15,
    color: theme.colors.text,
  },
  settingSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  settingVersion: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  settingArrow: {
    fontSize: 20,
    color: theme.colors.textSecondary,
  },
  updateBadge: {
    backgroundColor: theme.colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  updateBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  unbindItem: {
    padding: theme.spacing.lg,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.sm,
  },
  unbindText: {
    fontSize: 15,
    color: theme.colors.danger,
    fontWeight: '500',
  },

  bottomSpace: {
    height: 20,
  },

  // 勋章弹窗
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  modalIcon: {
    fontSize: 72,
    marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  modalDate: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  modalCondition: {
    width: '100%',
    backgroundColor: theme.colors.highlight,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  modalConditionLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  modalConditionText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  modalButton: {
    width: '100%',
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
