/**
 * 设备详情 / 监控 / 设置页面
 *
 * 入口：/DeviceBind/[id]
 * 内容：
 *  - 顶部状态卡片：图标 + 名称 + 在线/电量 + 绑定儿童 + 序列号
 *  - 实时监控：在线状态、最后在线、电量、固件版本
 *  - 今日坐姿：弯腰驼背、低头趴桌、躺卧玩手机的统计（前端基于 child_posture_record 后端接口，暂无则用占位演示）
 *  - 视觉坐姿设置：总开关 + 三类提醒独立开关 + 时长阈值
 *  - AI 人设：可查看与编辑人设 prompt
 *  - 操作：保存设置 / 解绑 / 删除
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import { useDeviceStore, useAuthStore, useChildStore, alert } from '@/store';
import { getDeviceTypeLabel, getOnlineStatusLabel, getDeviceStatusLabel } from '@/api/device';
import type { ChildListItem } from '@/api/child';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

const DEVICE_TYPE_EMOJI: Record<string, string> = {
  plush_toy: '🧸',
  robot: '🤖',
  tablet: '📱',
};

// 与 schema 对齐: 1-开启 2-关闭
type VisionFlag = 1 | 2;

interface PostureStat {
  hunch: number;
  lowHead: number;
  liePhone: number;
  corrected: number;
}

interface TodayPostureResp {
  stat: PostureStat;
  totalCorrectedRatio: number;
}

// 临时占位：后端暂无该接口时使用。下阶段会接入 /devices/:id/posture/today
const PLACEHOLDER_TODAY: TodayPostureResp = {
  stat: { hunch: 3, lowHead: 1, liePhone: 0, corrected: 3 },
  totalCorrectedRatio: 75,
};

export default function DeviceDetailPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const deviceId = Number(params.id);

  const { user } = useAuthStore();
  const { currentDevice, fetchDevice, updateDevice, unbindDevice, deleteDevice } =
    useDeviceStore();
  const { children, fetchChildren } = useChildStore();

  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  // 编辑态
  const [aiPersonaDraft, setAiPersonaDraft] = useState('');
  const [personaDirty, setPersonaDirty] = useState(false);
  const [visionDraft, setVisionDraft] = useState({
    enable: 1 as VisionFlag,
    hunch: 1 as VisionFlag,
    lowHead: 1 as VisionFlag,
    liePhone: 1 as VisionFlag,
    threshold: 120,
  });
  const [visionDirty, setVisionDirty] = useState(false);

  const today = useMemo<TodayPostureResp>(() => PLACEHOLDER_TODAY, []);

  const loadAll = useCallback(async () => {
    if (!deviceId) return;
    setRefreshing(true);
    try {
      await Promise.all([fetchDevice(deviceId), fetchChildren()]);
    } finally {
      setRefreshing(false);
    }
  }, [deviceId, fetchDevice, fetchChildren]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // 当 currentDevice 变化时，同步表单
  useEffect(() => {
    if (!currentDevice) return;
    setAiPersonaDraft(currentDevice.aiPersona ?? '');
    setPersonaDirty(false);
    setVisionDraft({
      enable: currentDevice.visionEnable,
      hunch: currentDevice.visionRemindHunch,
      lowHead: currentDevice.visionRemindLowHead,
      liePhone: currentDevice.visionRemindLiePhone,
      threshold: currentDevice.visionDurationThreshold,
    });
    setVisionDirty(false);
  }, [currentDevice]);

  const boundChild = useMemo<ChildListItem | undefined>(() => {
    if (!currentDevice?.childId) return undefined;
    return children.find((c) => c.id === currentDevice.childId);
  }, [children, currentDevice]);

  const isOnline = currentDevice?.isOnline === 1;
  const statusOk = currentDevice?.status === 1;

  const onChangeVision = <K extends keyof typeof visionDraft>(
    key: K,
    value: (typeof visionDraft)[K],
  ) => {
    setVisionDraft((s) => ({ ...s, [key]: value }));
    setVisionDirty(true);
  };

  const handleSave = async () => {
    if (!currentDevice) return;
    if (!personaDirty && !visionDirty) {
      alert.show('提示', '没有需要保存的改动');
      return;
    }
    setSaving(true);
    const ok = await updateDevice({
      id: currentDevice.id,
      ...(personaDirty ? { aiPersona: aiPersonaDraft.trim() } : {}),
      ...(visionDirty
        ? {
            visionEnable: visionDraft.enable,
            visionRemindHunch: visionDraft.hunch,
            visionRemindLowHead: visionDraft.lowHead,
            visionRemindLiePhone: visionDraft.liePhone,
            visionDurationThreshold: visionDraft.threshold,
          }
        : {}),
    });
    setSaving(false);
    if (ok) {
      alert.show('成功', '设置已保存');
      setPersonaDirty(false);
      setVisionDirty(false);
    }
  };

  const handleReassignChild = () => {
    if (!currentDevice) return;
    if (children.length === 0) {
      alert.show('提示', '还没有可绑定的儿童，请先添加儿童档案');
      return;
    }
    if (isOnline) {
      alert.show('提示', '设备当前在线，请让设备先结束对话再切换绑定');
      return;
    }
    Alert.alert(
      '切换绑定儿童',
      `当前设备「${currentDevice.deviceName}」${
        boundChild ? `已绑定「${boundChild.childName}」` : '尚未绑定儿童'
      }，选择新的绑定儿童：`,
      [
        { text: '取消', style: 'cancel' },
        ...children.map((c) => ({
          text: c.childName,
          onPress: async () => {
            if (!user?.id) return;
            const success = await useDeviceStore
              .getState()
              .bindDevice(currentDevice.id, user.id, c.id);
            if (success) {
              alert.show('成功', `已切换到「${c.childName}」`);
              await loadAll();
            }
          },
        })),
      ],
    );
  };

  const handleUnbind = () => {
    if (!currentDevice) return;
    if (!boundChild) {
      alert.show('提示', '该设备当前未绑定儿童');
      return;
    }
    if (isOnline) {
      alert.show('提示', '设备当前在线，请让设备先结束对话再解绑');
      return;
    }
    alert.confirm(
      '解绑设备',
      `确定要从「${boundChild.childName}」解绑「${currentDevice.deviceName}」吗？`,
      async () => {
        const ok = await unbindDevice(currentDevice.id);
        if (ok) {
          alert.show('成功', '已解绑');
          router.back();
        }
      },
    );
  };

  const handleDelete = () => {
    if (!currentDevice) return;
    if (isOnline) {
      alert.show('提示', '设备当前在线，请先解绑并离线后再删除');
      return;
    }
    alert.confirm(
      '删除设备',
      `删除设备「${currentDevice.deviceName}」将彻底清除其绑定关系与配置，不可恢复`,
      async () => {
        const ok = await deleteDevice(currentDevice.id);
        if (ok) {
          router.replace('/DeviceBind');
        }
      },
    );
  };

  if (!deviceId) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>设备详情</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>设备 ID 缺失</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentDevice) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>设备详情</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingBox}>
          {refreshing ? (
            <ActivityIndicator color="#007AFF" />
          ) : (
            <Text style={styles.loadingText}>未获取到设备信息</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const emoji = DEVICE_TYPE_EMOJI[currentDevice.deviceType] || '📱';
  const lastTimeText = currentDevice.lastOnlineAt
    ? formatDateTime(currentDevice.lastOnlineAt)
    : '从未在线';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设备详情</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadAll} />
        }
      >
        {/* 顶部状态卡片 */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Text style={styles.heroIconText}>{emoji}</Text>
            <View
              style={[
                styles.heroBadge,
                {
                  backgroundColor:
                    !statusOk
                      ? '#FA8C16'
                      : isOnline
                      ? '#52C41A'
                      : '#999',
                },
              ]}
            >
              <Text style={styles.heroBadgeText}>
                {statusOk
                  ? getOnlineStatusLabel(currentDevice.isOnline)
                  : getDeviceStatusLabel(currentDevice.status)}
              </Text>
            </View>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{currentDevice.deviceName}</Text>
            <Text style={styles.heroType}>
              {getDeviceTypeLabel(currentDevice.deviceType)} · SN {currentDevice.deviceSn}
            </Text>
            <Text style={styles.heroFirmware}>
              固件：{currentDevice.firmwareVersion || '未上报'}
              {currentDevice.configVersion
                ? ` · 配置 ${currentDevice.configVersion}`
                : ''}
            </Text>
          </View>
        </View>

        {/* 实时状态 */}
        <SectionTitle title="实时状态" />
        <View style={styles.statRow}>
          <StatBlock
            label="在线状态"
            value={
              !statusOk
                ? getDeviceStatusLabel(currentDevice.status)
                : isOnline
                ? '在线'
                : '离线'
            }
            tone={
              !statusOk ? 'warn' : isOnline ? 'good' : 'mute'
            }
          />
          <StatBlock
            label="电量"
            value={
              currentDevice.battery !== null && currentDevice.battery !== undefined
                ? `${currentDevice.battery}%`
                : '—'
            }
            tone={
              currentDevice.battery === null || currentDevice.battery === undefined
                ? 'mute'
                : currentDevice.battery < 20
                ? 'warn'
                : 'good'
            }
          />
          <StatBlock
            label="最后在线"
            value={lastTimeText}
            tone="mute"
            small
          />
        </View>

        {/* 绑定儿童 */}
        <SectionTitle title="绑定儿童" />
        <View style={styles.bindCard}>
          <View style={styles.bindCardHeader}>
            <Text style={styles.bindCardTitle}>
              {boundChild
                ? `👶 ${boundChild.childName}`
                : '⚠️ 该设备未绑定儿童'}
            </Text>
            <TouchableOpacity
              style={styles.bindCardBtn}
              onPress={handleReassignChild}
            >
              <Text style={styles.bindCardBtnText}>
                {boundChild ? '切换' : '立即绑定'}
              </Text>
            </TouchableOpacity>
          </View>
          {boundChild ? (
            <View style={styles.bindCardMeta}>
              <Text style={styles.bindCardMetaText}>
                {boundChild.gender === 1
                  ? '男'
                  : boundChild.gender === 2
                  ? '女'
                  : '未知'}
                {boundChild.age !== undefined ? ` · ${boundChild.age}岁` : ''}
              </Text>
              <Text style={styles.bindCardTime}>
                绑定自 {boundChild.createdAt ? formatDateTime(boundChild.createdAt) : '—'}
              </Text>
            </View>
          ) : (
            <Text style={styles.bindCardHint}>
              绑定后设备上的对话历史、积分、自律打卡会与该儿童档案关联
            </Text>
          )}
        </View>

        {/* 今日坐姿 */}
        <SectionTitle title="今日坐姿" />
        <View style={styles.postureGrid}>
          <PostureBlock
            emoji="🙇"
            label="弯腰驼背"
            count={today.stat.hunch}
          />
          <PostureBlock
            emoji="😴"
            label="低头趴桌"
            count={today.stat.lowHead}
          />
          <PostureBlock
            emoji="📱"
            label="躺卧玩手机"
            count={today.stat.liePhone}
          />
        </View>
        <View style={styles.postureSummary}>
          <Text style={styles.postureSummaryText}>
            今日累计主动纠正{' '}
            <Text style={styles.postureSummaryNum}>
              {today.stat.corrected}
            </Text>{' '}
            次 / 总触发{' '}
            <Text style={styles.postureSummaryNum}>
              {today.stat.hunch + today.stat.lowHead + today.stat.liePhone}
            </Text>{' '}
            次，纠正率{' '}
            <Text style={styles.postureSummaryNum}>
              {today.totalCorrectedRatio}%
            </Text>
          </Text>
          <Text style={styles.postureTip}>
            * 当前数据为演示占位，待后端 /devices/:id/posture/today 接口接入后展示实时数据
          </Text>
        </View>

        {/* 视觉坐姿设置 */}
        <SectionTitle title="视觉坐姿提醒" />
        <View style={styles.settingCard}>
          <SettingRow
            label="视觉坐姿识别总开关"
            hint="关闭后设备将不会执行任何坐姿检测"
            value={visionDraft.enable === 1}
            onValueChange={(v) => onChangeVision('enable', v ? 1 : 2)}
          />
          <Divider />
          <SettingRow
            label="驼背弯腰提醒"
            value={visionDraft.hunch === 1}
            disabled={visionDraft.enable === 2}
            onValueChange={(v) => onChangeVision('hunch', v ? 1 : 2)}
          />
          <SettingRow
            label="低头趴桌提醒"
            value={visionDraft.lowHead === 1}
            disabled={visionDraft.enable === 2}
            onValueChange={(v) => onChangeVision('lowHead', v ? 1 : 2)}
          />
          <SettingRow
            label="躺卧玩手机提醒"
            value={visionDraft.liePhone === 1}
            disabled={visionDraft.enable === 2}
            onValueChange={(v) => onChangeVision('liePhone', v ? 1 : 2)}
          />
          <Divider />
          <View style={styles.thresholdRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.thresholdLabel}>
                触发阈值
              </Text>
              <Text style={styles.thresholdHint}>
                持续不良姿态超过该秒数才触发语音提醒
              </Text>
            </View>
            <View style={styles.thresholdInputWrap}>
              <TextInput
                style={styles.thresholdInput}
                keyboardType="number-pad"
                value={String(visionDraft.threshold)}
                editable={visionDraft.enable === 1}
                onChangeText={(v) => {
                  const n = Number(v.replace(/\D/g, ''));
                  onChangeVision('threshold', Math.max(30, Math.min(600, n || 0)));
                }}
              />
              <Text style={styles.thresholdUnit}>秒</Text>
            </View>
          </View>
        </View>

        {/* AI 人设 */}
        <SectionTitle title="AI 对话人设" />
        <View style={styles.personaCard}>
          <Text style={styles.personaHint}>
            AI 在与孩子对话时会参考这段人设来调整语气、口吻与表达。
          </Text>
          <TextInput
            style={styles.personaInput}
            multiline
            value={aiPersonaDraft}
            onChangeText={(v) => {
              setAiPersonaDraft(v);
              setPersonaDirty(true);
            }}
            placeholder="例如：你是一个温柔可爱的陪伴玩偶…"
            placeholderTextColor="#999"
            maxLength={500}
          />
          <View style={styles.personaMeta}>
            <Text style={styles.personaMetaText}>
              {aiPersonaDraft.length}/500
            </Text>
            <TouchableOpacity
              disabled={!personaDirty}
              onPress={() => {
                setAiPersonaDraft(currentDevice.aiPersona ?? '');
                setPersonaDirty(false);
              }}
            >
              <Text
                style={[
                  styles.personaResetText,
                  !personaDirty && { color: '#CCC' },
                ]}
              >
                恢复原值
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 操作按钮 */}
        <TouchableOpacity
          style={[
            styles.saveBtn,
            (!visionDirty && !personaDirty) && styles.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={saving || (!visionDirty && !personaDirty)}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>保存设置</Text>
          )}
        </TouchableOpacity>

        <View style={styles.dangerZone}>
          <Text style={styles.dangerZoneTitle}>危险操作</Text>
          <TouchableOpacity
            style={[styles.dangerBtn, !boundChild && styles.dangerBtnDisabled]}
            disabled={!boundChild}
            onPress={handleUnbind}
          >
            <Text
              style={[
                styles.dangerBtnText,
                !boundChild && { color: '#CCC' },
              ]}
            >
              解绑设备
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteBtnText}>删除设备</Text>
          </TouchableOpacity>
          <Text style={styles.dangerHint}>
            删除设备前请先解绑并解除所有关联，否则可能影响儿童积分与打卡记录统计。
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// =================== 子组件 ===================

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function StatBlock({
  label,
  value,
  tone,
  small,
}: {
  label: string;
  value: string;
  tone: 'good' | 'warn' | 'mute';
  small?: boolean;
}) {
  const color =
    tone === 'good'
      ? '#52C41A'
      : tone === 'warn'
      ? '#FA8C16'
      : '#666';
  return (
    <View style={styles.statBlock}>
      <Text
        style={[
          styles.statValue,
          { color },
          small && { fontSize: 12, fontWeight: '500' },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PostureBlock({
  emoji,
  label,
  count,
}: {
  emoji: string;
  label: string;
  count: number;
}) {
  return (
    <View style={styles.postureBlock}>
      <Text style={styles.postureEmoji}>{emoji}</Text>
      <Text
        style={[
          styles.postureCount,
          count > 0 ? { color: '#FA8C16' } : { color: '#52C41A' },
        ]}
      >
        {count}
      </Text>
      <Text style={styles.postureLabel}>{label}</Text>
    </View>
  );
}

function SettingRow({
  label,
  hint,
  value,
  disabled,
  onValueChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text
          style={[styles.settingLabel, disabled && { color: '#BBB' }]}
        >
          {label}
        </Text>
        {hint ? (
          <Text
            style={[styles.settingHint, disabled && { color: '#DDD' }]}
          >
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: '#E0E0E0', true: '#52C41A' }}
        thumbColor={value ? '#fff' : '#f4f3f4'}
      />
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

// =================== 工具 ===================

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n: number) => `${n}`.padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return iso;
  }
}

// =================== 样式 ===================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.default,
  },
  backText: {
    fontSize: 28,
    color: palette.primary,
    fontWeight: '300',
    width: 40,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  placeholder: {
    width: 40,
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: palette.warning,
    fontSize: fontSize.sm,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: palette.text.secondary,
    fontSize: fontSize.sm,
  },
  content: {
    padding: spacing.sm,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 6,
    marginBottom: spacing.xs,
    ...shadow.light,
  },
  heroIcon: {
    alignItems: 'center',
    marginRight: spacing.sm,
    width: 72,
  },
  heroIconText: {
    fontSize: 40,
    marginBottom: 6,
  },
  heroBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.small,
  },
  heroBadgeText: {
    color: palette.text.inverse,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  heroInfo: {
    flex: 1,
  },
  heroName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  heroType: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: 2,
  },
  heroFirmware: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    fontWeight: fontWeight.medium,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xxs,
  },
  statRow: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.xs,
  },
  statBlock: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  bindCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 6,
  },
  bindCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bindCardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    flexShrink: 1,
  },
  bindCardBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: palette.primaryLight,
  },
  bindCardBtnText: {
    fontSize: fontSize.sm,
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },
  bindCardMeta: {
    marginTop: spacing.xs,
  },
  bindCardMetaText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: 4,
  },
  bindCardTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  bindCardHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  postureGrid: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.xs,
  },
  postureBlock: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
  },
  postureEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  postureCount: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: 2,
  },
  postureLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  postureSummary: {
    backgroundColor: palette.bg.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border.light,
    borderBottomLeftRadius: radius.largeCard,
    borderBottomRightRadius: radius.largeCard,
    padding: spacing.sm,
  },
  postureSummaryText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 20,
  },
  postureSummaryNum: {
    color: palette.warning,
    fontWeight: fontWeight.bold,
  },
  postureTip: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 4,
  },
  settingCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.sm + 6,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
  },
  settingLabel: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  settingHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border.light,
  },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
  },
  thresholdLabel: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  thresholdHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
    lineHeight: 16,
  },
  thresholdInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.border.default,
    borderRadius: radius.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  thresholdInput: {
    minWidth: 50,
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
    padding: 0,
  },
  thresholdUnit: {
    marginLeft: spacing.xs,
    color: palette.text.tertiary,
    fontSize: fontSize.sm,
  },
  personaCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 6,
  },
  personaHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: spacing.xs,
    lineHeight: 18,
  },
  personaInput: {
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.button,
    padding: spacing.sm + 4,
    fontSize: fontSize.sm,
    color: palette.text.primary,
    minHeight: 100,
    textAlignVertical: 'top',
    lineHeight: 20,
  },
  personaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  personaMetaText: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  personaResetText: {
    fontSize: fontSize.sm,
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },
  saveBtn: {
    marginTop: spacing.lg,
    backgroundColor: palette.primary,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.largeCard,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: palette.primaryLight,
  },
  saveBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  dangerZone: {
    marginTop: spacing.xl,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 6,
  },
  dangerZoneTitle: {
    fontSize: fontSize.sm,
    color: palette.warning,
    marginBottom: spacing.sm,
    fontWeight: fontWeight.semibold,
  },
  dangerBtn: {
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.button,
    alignItems: 'center',
    backgroundColor: palette.warningLight,
    marginBottom: spacing.xs,
  },
  dangerBtnDisabled: {
    backgroundColor: palette.bg.subtle,
  },
  dangerBtnText: {
    color: palette.warning,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  deleteBtn: {
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.button,
    alignItems: 'center',
    backgroundColor: palette.dangerLight,
  },
  deleteBtnText: {
    color: palette.danger,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  dangerHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
});
