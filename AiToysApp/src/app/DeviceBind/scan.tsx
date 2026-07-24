/**
 * 设备绑定 - 扫码 / 手动输入 页
 *
 * 入口：/DeviceBind/scan
 * 功能：
 *  - 模拟扫码（生成一个符合 schema 的 SN，假装识别二维码）
 *  - 手动输入 SN
 *  - 注册设备（deviceApi.registerDevice）
 *  - 选择儿童（后端 BindDevice 要求必填 childId）
 *  - 绑定设备并回到列表页
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDeviceStore, useChildStore, useAuthStore, alert } from '@/store';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';

const SN_PREFIX = 'PLUSH'; // 模拟生成序列号前缀

function generateMockSn(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${SN_PREFIX}-${ts}${rand}`.slice(0, 64);
}

function isValidSn(s: string): boolean {
  // 简单校验：长度 4-64，只允许字母数字与连字符
  return /^[A-Z0-9-]{4,64}$/i.test(s.trim());
}

export default function DeviceScanPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { registerDevice, bindDevice } = useDeviceStore();
  const { children, fetchChildren } = useChildStore();

  const [phase, setPhase] = useState<'scan' | 'select-child' | 'binding'>(
    'scan',
  );
  const [sn, setSn] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [deviceName, setDeviceName] = useState('小玩偶');
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 扫码动画
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanAnim]);

  // 默认选中第一个儿童
  useEffect(() => {
    if (!selectedChildId && children.length > 0) {
      setSelectedChildId(children[0].id);
    }
  }, [children, selectedChildId]);

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 180],
  });

  // ====== 模拟扫码 ======
  const handleMockScan = useCallback(() => {
    const newSn = generateMockSn();
    setSn(newSn);
    setManualInput(newSn);
    // 进入选儿童 phase
    setPhase('select-child');
  }, []);

  const handleManualSubmit = useCallback(() => {
    const v = manualInput.trim();
    if (!isValidSn(v)) {
      alert.show('提示', '请输入合法的设备序列号（字母/数字/连字符，4-64 位）');
      return;
    }
    setSn(v.toUpperCase());
    setPhase('select-child');
  }, [manualInput]);

  const handleBind = useCallback(async () => {
    if (!sn) return;
    if (!user?.id) {
      alert.show('提示', '账号信息不完整，请重新登录');
      return;
    }
    if (!selectedChildId) {
      alert.show('提示', '请选择要绑定的儿童');
      return;
    }
    if (children.length === 0) {
      alert.show('提示', '请先在「儿童管理」中创建儿童档案后再绑定设备');
      return;
    }

    setSubmitting(true);
    setPhase('binding');
    try {
      // 1) 注册设备（如果不存在则创建）
      const registered = await registerDevice(sn, deviceName.trim() || undefined);
      // 2) 绑定到选中儿童
      const deviceId = registered?.id;
      if (!deviceId) {
        alert.show('失败', '设备注册失败，请重试');
        setPhase('select-child');
        return;
      }
      const ok = await bindDevice(deviceId, user.id, selectedChildId);
      if (!ok) {
        alert.show('失败', '绑定失败，请重试');
        setPhase('select-child');
        return;
      }
      alert.show('成功', '绑定成功');
      router.replace('/DeviceBind');
    } finally {
      setSubmitting(false);
    }
  }, [
    sn,
    user?.id,
    selectedChildId,
    children.length,
    registerDevice,
    bindDevice,
    deviceName,
    router,
  ]);

  const canGoBack = phase === 'scan';

  // 当前选中儿童
  const selectedChild = useMemo(
    () => children.find((c) => c.id === selectedChildId),
    [children, selectedChildId],
  );

  if (phase === 'binding') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.bindingBox}>
          <ActivityIndicator color="#007AFF" size="large" />
          <Text style={styles.bindingTitle}>正在注册并绑定设备…</Text>
          <Text style={styles.bindingHint}>SN {sn}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (canGoBack ? router.back() : setPhase('scan'))}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {phase === 'scan' ? '添加设备' : '选择绑定儿童'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      {phase === 'scan' ? (
        <ScrollView contentContainerStyle={styles.content}>
          {/* 扫码区 */}
          <View style={styles.scanCard}>
            <View style={styles.scanBox}>
              <View style={styles.scanFrame}>
                <View style={[styles.scanCorner, styles.tl]} />
                <View style={[styles.scanCorner, styles.tr]} />
                <View style={[styles.scanCorner, styles.bl]} />
                <View style={[styles.scanCorner, styles.br]} />
                <Animated.View
                  style={[
                    styles.scanLine,
                    { transform: [{ translateY }] },
                  ]}
                />
                <Text style={styles.scanPlaceholder}>
                  将设备上的二维码置于框内
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.mockScanBtn}
              onPress={handleMockScan}
              activeOpacity={0.85}
            >
              <Text style={styles.mockScanIcon}>📷</Text>
              <Text style={styles.mockScanText}>模拟扫码</Text>
            </TouchableOpacity>
            <Text style={styles.mockHint}>
              * 由于 Expo Web 暂不支持摄像头，开发环境提供模拟二维码识别
            </Text>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>或</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* 手动输入 */}
          <View style={styles.manualCard}>
            <Text style={styles.manualTitle}>手动输入设备序列号</Text>
            <TextInput
              style={styles.input}
              placeholder="例如 PLUSH-AB12CD34"
              placeholderTextColor="#999"
              autoCapitalize="characters"
              autoCorrect={false}
              value={manualInput}
              onChangeText={setManualInput}
              maxLength={64}
            />
            <Text style={styles.manualLabel}>设备昵称（可选）</Text>
            <TextInput
              style={styles.input}
              placeholder="例如 小玩偶"
              placeholderTextColor="#999"
              value={deviceName}
              onChangeText={setDeviceName}
              maxLength={20}
            />
            <TouchableOpacity
              style={[
                styles.manualBtn,
                !isValidSn(manualInput) && styles.manualBtnDisabled,
              ]}
              disabled={!isValidSn(manualInput)}
              onPress={handleManualSubmit}
            >
              <Text style={styles.manualBtnText}>继续</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        // === phase === 'select-child' ===
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.snCard}>
            <Text style={styles.snLabel}>扫描到设备</Text>
            <Text style={styles.snValue}>{sn}</Text>
            <TouchableOpacity onPress={() => setPhase('scan')}>
              <Text style={styles.snChange}>重新扫描</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.snCard}>
            <Text style={styles.snLabel}>设备昵称</Text>
            <TextInput
              style={[styles.input, { marginTop: 6 }]}
              value={deviceName}
              onChangeText={setDeviceName}
              maxLength={20}
              placeholderTextColor="#999"
            />
          </View>

          <Text style={styles.sectionTitle}>选择要绑定的儿童</Text>
          <Text style={styles.sectionHint}>
            每个设备只能绑定一个儿童档案，被绑定儿童将独占此设备的所有数据。
          </Text>

          {children.length === 0 ? (
            <View style={styles.noChildCard}>
              <Text style={styles.noChildEmoji}>👶</Text>
              <Text style={styles.noChildText}>还没有儿童档案</Text>
              <Text style={styles.noChildHint}>
                绑定前请先在「儿童管理」中创建至少一个儿童档案
              </Text>
              <TouchableOpacity
                style={styles.noChildBtn}
                onPress={() => router.push('/ChildManage')}
              >
                <Text style={styles.noChildBtnText}>去添加</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.childList}>
              {children.map((c) => {
                const isSelected = c.id === selectedChildId;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.childItem,
                      isSelected && styles.childItemSelected,
                    ]}
                    onPress={() => setSelectedChildId(c.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.childAvatar}>
                      <Text style={styles.childAvatarText}>
                        {c.gender === 1
                          ? '👦'
                          : c.gender === 2
                          ? '👧'
                          : '🧒'}
                      </Text>
                    </View>
                    <View style={styles.childInfo}>
                      <Text style={styles.childName}>{c.childName}</Text>
                      <Text style={styles.childMeta}>
                        {c.gender === 1
                          ? '男'
                          : c.gender === 2
                          ? '女'
                          : '未知'}
                        {c.age !== undefined ? ` · ${c.age}岁` : ''}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.childRadio,
                        isSelected && styles.childRadioSelected,
                      ]}
                    >
                      {isSelected ? (
                        <View style={styles.childRadioInner} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.bindBtn,
              (!selectedChildId || children.length === 0 || submitting) &&
                styles.bindBtnDisabled,
            ]}
            disabled={
              !selectedChildId || children.length === 0 || submitting
            }
            onPress={handleBind}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.bindBtnText}>
                绑定
                {selectedChild
                  ? ` 到「${selectedChild.childName}」`
                  : ' 设备'}
              </Text>
            )}
          </TouchableOpacity>
          <Text style={styles.bindTip}>
            设备若已注册过，绑定会自动关联其现有 AI 配置；如果是新设备，会自动初始化默认人设。
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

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
  bindingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bindingTitle: {
    marginTop: spacing.lg,
    fontSize: fontSize.lg,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  bindingHint: {
    marginTop: spacing.xs,
    color: palette.text.secondary,
    fontSize: fontSize.sm,
  },
  content: {
    padding: spacing.md,
  },
  scanCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    alignItems: 'center',
  },
  scanBox: {
    width: 240,
    height: 240,
    backgroundColor: '#1a1a1a',
    borderRadius: radius.largeCard,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  scanFrame: {
    flex: 1,
    margin: 12,
    position: 'relative',
  },
  scanCorner: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderColor: '#52C41A',
  },
  tl: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  tr: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  bl: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  br: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#52C41A',
    opacity: 0.85,
  },
  scanPlaceholder: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textAlign: 'center',
    position: 'absolute',
    bottom: -22,
    left: 0,
    right: 0,
  },
  mockScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  mockScanIcon: {
    fontSize: 18,
    color: palette.text.inverse,
    marginRight: spacing.xs,
  },
  mockScanText: {
    color: palette.text.inverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  mockHint: {
    marginTop: spacing.xs,
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: palette.border.default,
  },
  dividerText: {
    marginHorizontal: spacing.sm,
    color: palette.text.tertiary,
    fontSize: fontSize.sm,
  },
  manualCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
  },
  manualTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
  },
  manualLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.button,
    padding: spacing.sm + 4,
    fontSize: fontSize.md,
    color: palette.text.primary,
  },
  manualBtn: {
    marginTop: spacing.md,
    backgroundColor: palette.primary,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.card,
    alignItems: 'center',
  },
  manualBtnDisabled: {
    backgroundColor: palette.primaryLight,
  },
  manualBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  snCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 6,
    marginBottom: spacing.sm,
  },
  snLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: spacing.xxs,
  },
  snValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  snChange: {
    fontSize: fontSize.sm,
    color: palette.primary,
  },
  sectionTitle: {
    fontSize: fontSize.sm + 1,
    color: palette.text.primary,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  sectionHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  noChildCard: {
    backgroundColor: palette.warningLight,
    borderRadius: radius.largeCard,
    padding: spacing.lg,
    alignItems: 'center',
  },
  noChildEmoji: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  noChildText: {
    fontSize: fontSize.md,
    color: palette.warning,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xxs,
  },
  noChildHint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  noChildBtn: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: palette.warning,
  },
  noChildBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  childList: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    overflow: 'hidden',
  },
  childItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm + 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
  },
  childItemSelected: {
    backgroundColor: palette.primaryLight,
  },
  childAvatar: {
    width: 40,
    height: 40,
    backgroundColor: palette.bg.subtle,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  childAvatarText: {
    fontSize: 22,
  },
  childInfo: {
    flex: 1,
  },
  childName: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  childMeta: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  childRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: palette.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childRadioSelected: {
    borderColor: palette.primary,
  },
  childRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.primary,
  },
  bindBtn: {
    marginTop: spacing.md,
    backgroundColor: palette.primary,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.largeCard,
    alignItems: 'center',
  },
  bindBtnDisabled: {
    backgroundColor: palette.primaryLight,
  },
  bindBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  bindTip: {
    marginTop: spacing.xs,
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
