
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Pressable,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  deviceApi,
  getDeviceTypeLabel,
  type CheckSnResult,
  type DeviceDetail,
} from '@/api/deviceApi';
import { useAuthStore, useChildStore, alert } from '@/store';
import { boxShadowOf } from '@/styles/shadow';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
type Tab = 'scan' | 'manual';

interface PreviewDevice {
  deviceSn: string;
  deviceType?: CheckSnResult['deviceType'];
  deviceName: string;
}

const SN_RE = /^[A-Za-z0-9]{12,20}$/;
const DEFAULT_DEVICE_NAMES = ['小玩偶', '小白熊', '小恐龙', '小兔子', '其他'];

export default function BindDevicePage() {
  const styles = useStyles();

  const router = useRouter();
  const { user } = useAuthStore();
  const { children, currentChild, fetchChildren, selectChild } = useChildStore();

  // ===== 全部 hook =====
  const [tab, setTab] = useState<Tab>('scan');

  // 扫码相关
  const [scanActive, setScanActive] = useState(false);
  const [scanUnsupported, setScanUnsupported] = useState(false);
  const [scanError, setScanError] = useState('');

  // 手动输入相关
  const [sn, setSn] = useState('');
  const [snErr, setSnErr] = useState('');
  const [checking, setChecking] = useState(false);

  // 预览 / 提交
  const [preview, setPreview] = useState<PreviewDevice | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [bindChildId, setBindChildId] = useState<number | null>(
    currentChild?.id ?? null,
  );
  const [bindDeviceName, setBindDeviceName] = useState(DEFAULT_DEVICE_NAMES[0]);
  const [binding, setBinding] = useState(false);
  const [bound, setBound] = useState(false);

  // web camera ref
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const rafRef = useRef<number | null>(null);

  // ===== 初始化：拉孩子列表 =====
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  // 默认选当前孩子
  useEffect(() => {
    if (!bindChildId && currentChild) {
      setBindChildId(currentChild.id);
    }
  }, [bindChildId, currentChild]);

  useEffect(() => {
    if (!bindChildId && children.length > 0) {
      setBindChildId(children[0].id);
    }
  }, [bindChildId, children]);

  // ===== 切换 Tab =====
  const switchTab = useCallback((t: Tab) => {
    setTab(t);
    setPreview(null);
    setPreviewError('');
    setSnErr('');
  }, []);

  // ===== 扫码逻辑（web 端用 BarcodeDetector） =====
  const stopScan = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanActive(false);
  }, []);

  const handleScanResult = useCallback((detectedSn: string) => {
    if (!SN_RE.test(detectedSn)) {
      setScanError(`识别到「${detectedSn}」，但不是合法 SN 格式`);
      return;
    }
    stopScan();
    setSn(detectedSn);
    void checkAndPreview(detectedSn);
  }, []);

  useEffect(() => {
    return () => stopScan();
  }, [stopScan]);

  const startScan = useCallback(async () => {
    setScanError('');
    if (Platform.OS !== 'web') {
      setScanUnsupported(true);
      setScanError('当前平台不支持扫码，请切换到「手动输入」');
      return;
    }
    try {
      // 检测 BarcodeDetector 支持
      // @ts-ignore
      if (typeof window === 'undefined' || !window.BarcodeDetector) {
        setScanUnsupported(true);
        setScanError('当前浏览器不支持扫码，请使用「手动输入」');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      // @ts-ignore
      detectorRef.current = new window.BarcodeDetector({
        formats: ['qr_code', 'code_128', 'code_39', 'ean_13'],
      });
      setScanActive(true);
      // 等 video 渲染后启动循环
      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.setAttribute('playsinline', 'true');
          void videoRef.current.play();
          tickDetect();
        }
      });
    } catch (e: any) {
      console.warn('[scan] start failed', e);
      setScanUnsupported(true);
      setScanError(
        e?.name === 'NotAllowedError'
          ? '摄像头权限被拒绝，请在浏览器中允许后刷新'
          : '无法启动摄像头，请使用「手动输入」',
      );
    }
  }, []);

  const tickDetect = useCallback(async () => {
    if (!videoRef.current || !detectorRef.current || !streamRef.current) return;
    try {
      const codes = await detectorRef.current.detect(videoRef.current);
      if (codes && codes.length > 0) {
        const raw = codes[0]?.rawValue || codes[0]?.raw || '';
        if (raw) {
          handleScanResult(String(raw).trim().toUpperCase());
          return;
        }
      }
    } catch {
      /* ignore single frame errors */
    }
    rafRef.current = requestAnimationFrame(tickDetect);
  }, [handleScanResult]);

  // ===== 手动校验 + 预览 =====
  const checkAndPreview = useCallback(async (snValue?: string) => {
    const target = (snValue ?? sn).trim().toUpperCase();
    if (!target) {
      setSnErr('请输入设备 SN 码');
      return;
    }
    if (!SN_RE.test(target)) {
      setSnErr('SN 码格式不正确（12-20 位字母数字）');
      return;
    }
    setSnErr('');
    setPreviewError('');
    setPreview(null);
    setChecking(true);
    try {
      let result: CheckSnResult | null = null;
      try {
        const r: any = await deviceApi.checkSn(target);
        result = (r?.data as CheckSnResult) || (r as CheckSnResult) || null;
      } catch (e) {
        // 接口暂未实现：用 getDeviceBySn 做探测
        console.warn('[checkSn] 接口暂未实现，回退到 getDeviceBySn');
        try {
          const r: any = await deviceApi.getDeviceBySn(target);
          const detail = (r?.data as DeviceDetail) || (r as DeviceDetail);
          if (detail?.id) {
            result = {
              valid: true,
              deviceType: detail.deviceType,
              alreadyBound: !!detail.userId,
            };
          } else {
            result = { valid: true };
          }
        } catch {
          // 没找到也允许用户预览（说明这是新设备）
          result = { valid: true };
        }
      }

      if (!result || result.valid === false) {
        setSnErr('SN 码无效或设备不存在');
        return;
      }
      if (result.alreadyBound) {
        setSnErr('该设备已绑定其他账号');
        return;
      }

      setPreview({
        deviceSn: target,
        deviceType: result.deviceType,
        deviceName: DEFAULT_DEVICE_NAMES[0],
      });
    } catch (e: any) {
      setSnErr(e?.message || '查询失败，请稍后重试');
    } finally {
      setChecking(false);
    }
  }, [sn]);

  // ===== 确认绑定 =====
  const handleConfirmBind = useCallback(async () => {
    if (!preview) return;
    if (!bindChildId) {
      setPreviewError('请选择要绑定的孩子');
      return;
    }
    if (!user?.id) {
      alert.alert('提示', '登录状态已失效，请重新登录');
      return;
    }
    setBinding(true);
    setPreviewError('');
    try {
      await deviceApi.bindBySn({
        deviceSn: preview.deviceSn,
        childId: bindChildId,
        deviceName: bindDeviceName.trim() || '我的设备',
      });
      setBound(true);
      // 1.5 秒后跳设备管理
      setTimeout(() => {
        router.replace('/devices');
      }, 1500);
    } catch (e: any) {
      setPreviewError(e?.message || '绑定失败，请稍后重试');
    } finally {
      setBinding(false);
    }
  }, [preview, bindChildId, bindDeviceName, user, router]);

  // ===== 渲染 =====
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* 顶栏 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>绑定设备</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Tab 切换 */}
        <View style={styles.tabBar}>
          <Pressable
            onPress={() => switchTab('scan')}
            style={[styles.tab, tab === 'scan' && styles.tabActive]}
          >
            <Text
              style={[styles.tabText, tab === 'scan' && styles.tabTextActive]}
            >
              📷 扫码绑定
            </Text>
          </Pressable>
          <Pressable
            onPress={() => switchTab('manual')}
            style={[styles.tab, tab === 'manual' && styles.tabActive]}
          >
            <Text
              style={[styles.tabText, tab === 'manual' && styles.tabTextActive]}
            >
              ⌨️ 手动输入
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {tab === 'scan' ? (
            <ScanPanel
              scanActive={scanActive}
              scanUnsupported={scanUnsupported}
              scanError={scanError}
              videoRef={videoRef}
              onStart={startScan}
              onStop={stopScan}
              onFallbackManual={() => switchTab('manual')}
            />
          ) : (
            <ManualPanel
              sn={sn}
              setSn={setSn}
              snErr={snErr}
              setSnErr={setSnErr}
              checking={checking}
              onSubmit={() => checkAndPreview()}
            />
          )}

          {/* 预览区 */}
          {preview ? (
            <PreviewPanel
              preview={preview}
              bindDeviceName={bindDeviceName}
              setBindDeviceName={setBindDeviceName}
              bindChildId={bindChildId}
              setBindChildId={setBindChildId}
              children={children.map((c: any) => ({
                id: c.id,
                name: c.childName,
              }))}
              binding={binding}
              bound={bound}
              error={previewError}
              onConfirm={handleConfirmBind}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============ 扫码面板 ============
function ScanPanel({
  scanActive,
  scanUnsupported,
  scanError,
  videoRef,
  onStart,
  onStop,
  onFallbackManual,
}: {
  scanActive: boolean;
  scanUnsupported: boolean;
  scanError: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onStart: () => void;
  onStop: () => void;
  onFallbackManual: () => void;
}) {
  const c = useSemanticColors();
  const styles = useStyles();

  return (
    <View style={styles.scanCard}>
      <View style={styles.scanBox}>
        {Platform.OS === 'web' && scanActive ? (
          <video
            ref={videoRef as any}
            style={styles.scanVideo as any}
            autoPlay
            muted
            playsInline
          />
        ) : (
          <View style={styles.scanPlaceholder}>
            <Text style={styles.scanIcon}>📷</Text>
            <Text style={styles.scanHint}>
              将二维码放入框内{'\n'}自动识别
            </Text>
          </View>
        )}
        {/* 四角装饰 */}
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

      {scanError ? (
        <View style={styles.errBox}>
          <Text style={styles.errText}>{scanError}</Text>
        </View>
      ) : null}

      <View style={styles.scanActions}>
        {!scanActive ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={onStart}>
            <Text style={styles.primaryBtnText}>
              {scanUnsupported ? '重试打开相机' : '打开相机'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: c.danger }]}
            onPress={onStop}
          >
            <Text style={styles.primaryBtnText}>停止扫码</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.primaryBtn, styles.secondaryBtn]}
          onPress={onFallbackManual}
        >
          <Text style={[styles.primaryBtnText, styles.secondaryBtnText]}>
          切换到手动输入
        </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============ 手动输入面板 ============
function ManualPanel({
  sn,
  setSn,
  snErr,
  setSnErr,
  checking,
  onSubmit,
}: {
  sn: string;
  setSn: (v: string) => void;
  snErr: string;
  setSnErr: (v: string) => void;
  checking: boolean;
  onSubmit: () => void;
}) {
  const styles = useStyles();
  const c = useSemanticColors();

  return (
    <View style={styles.manualCard}>
      <Text style={styles.label}>设备 SN 码</Text>
      <TextInput
        style={[styles.input, snErr && styles.inputErr]}
        value={sn}
        onChangeText={(v) => {
          setSn(v.toUpperCase().replace(/[^A-Z0-9]/g, ''));
          if (snErr) setSnErr('');
        }}
        placeholder="请输入 16 位设备序列号"
        placeholderTextColor={c.textTertiary}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
      />
      {snErr ? <Text style={styles.errText}>{snErr}</Text> : null}
      <Text style={styles.hint}>
        序列号可在设备底部或包装盒上找到
      </Text>

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 16 }]}
        onPress={onSubmit}
        disabled={checking}
      >
        {checking ? (
          <ActivityIndicator color={c.textInverse} />
        ) : (
          <Text style={styles.primaryBtnText}>查询设备</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ============ 预览 / 绑定面板 ============
function PreviewPanel({
  preview,
  bindDeviceName,
  setBindDeviceName,
  bindChildId,
  setBindChildId,
  children,
  binding,
  bound,
  error,
  onConfirm,
}: {
  preview: PreviewDevice;
  bindDeviceName: string;
  setBindDeviceName: (v: string) => void;
  bindChildId: number | null;
  setBindChildId: (v: number) => void;
  children: {
 id: number; name: string }[];
  binding: boolean;
  bound: boolean;
  error: string;
  onConfirm: () => void;
}) {
  const styles = useStyles();
  const c = useSemanticColors();
  return (
    <View style={styles.previewCard}>
      <Text style={styles.previewTitle}>设备信息确认</Text>

      <View style={styles.previewRow}>
        <Text style={styles.previewLabel}>设备型号</Text>
        <Text style={styles.previewValue}>
          {getDeviceTypeLabel(preview.deviceType as any) || 'AI 毛绒玩具'}
        </Text>
      </View>
      <View style={styles.previewRow}>
        <Text style={styles.previewLabel}>SN 码</Text>
        <Text style={styles.previewValue} numberOfLines={1}>
          {preview.deviceSn}
        </Text>
      </View>

      <Text style={styles.previewLabel}>设备名称</Text>
      <TextInput
        style={styles.input}
        value={bindDeviceName}
        onChangeText={setBindDeviceName}
        placeholder="为设备起个名字"
        placeholderTextColor={c.textTertiary}
        maxLength={20}
      />
      <View style={styles.nameChips}>
        {['小玩偶', '小白熊', '小恐龙', '小兔子'].map((n) => (
          <TouchableOpacity
            key={n}
            onPress={() => setBindDeviceName(n)}
            style={[
              styles.nameChip,
              bindDeviceName === n && styles.nameChipActive,
            ]}
          >
            <Text
              style={[
                styles.nameChipText,
                bindDeviceName === n && styles.nameChipTextActive,
              ]}
            >
              {n}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.previewLabel}>绑定给孩子</Text>
      {children.length === 0 ? (
        <Text style={styles.warnText}>尚未添加任何孩子，请先在首页添加</Text>
      ) : (
        <View style={styles.childRow}>
          {children.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setBindChildId(c.id)}
              style={[
                styles.childChip,
                bindChildId === c.id && styles.childChipActive,
              ]}
            >
              <Text
                style={[
                  styles.childChipText,
                  bindChildId === c.id && styles.childChipTextActive,
                ]}
              >
                {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {error ? <Text style={styles.errText}>{error}</Text> : null}
      {bound ? (
        <View style={styles.successBox}>
          <Text style={styles.successEmoji}>🎉</Text>
          <Text style={styles.successText}>设备绑定成功！即将跳转...</Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[
          styles.primaryBtn,
          (binding || bound) && styles.primaryBtnDisabled,
        ]}
        onPress={onConfirm}
        disabled={binding || bound || children.length === 0}
      >
        {binding ? (
          <ActivityIndicator color={c.textInverse} />
        ) : (
          <Text style={styles.primaryBtnText}>确认绑定</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cardAlt },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backArrow: { fontSize: 28, color: c.textPrimary, lineHeight: 28 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },

  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: c.card,
    borderRadius: 10,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabActive: { backgroundColor: c.dangerTint },
  tabText: { fontSize: 14, color: c.textSecondary },
  tabTextActive: { color: c.info, fontWeight: '600' },

  scroll: { padding: 16, paddingBottom: 40 },

  // ===== 扫码 =====
  scanCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  scanBox: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 320,
    maxHeight: 320,
    backgroundColor: c.textPrimary,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanPlaceholder: { alignItems: 'center' },
  scanIcon: { fontSize: 56, marginBottom: 8 },
  scanHint: {
    color: c.textInverse,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    opacity: 0.85,
  },
  scanVideo: { width: '100%', height: '100%', objectFit: 'cover' as any },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: c.success,
  },
  cornerTL: { top: 16, left: 16, borderTopWidth: 3, borderLeftWidth: 3 },
  cornerTR: { top: 16, right: 16, borderTopWidth: 3, borderRightWidth: 3 },
  cornerBL: { bottom: 16, left: 16, borderBottomWidth: 3, borderLeftWidth: 3 },
  cornerBR: { bottom: 16, right: 16, borderBottomWidth: 3, borderRightWidth: 3 },

  errBox: {
    backgroundColor: c.dangerTint,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    alignSelf: 'stretch',
  },
  errText: {
    color: c.danger,
    fontSize: 13,
    marginTop: 4,
  },

  scanActions: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 16,
  },

  // ===== 手动 =====
  manualCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: c.textTertiary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: c.cardAlt,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: c.textPrimary,
    borderWidth: 1,
    borderColor: c.border,
  },
  inputErr: { borderColor: c.danger, backgroundColor: c.tints.rose },
  hint: { fontSize: 12, color: c.textTertiary, marginTop: 6 },

  // ===== 预览 =====
  previewCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 12,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  previewLabel: {
    fontSize: 13,
    color: c.textTertiary,
    marginTop: 12,
    marginBottom: 6,
  },
  previewValue: {
    fontSize: 14,
    color: c.textPrimary,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },

  nameChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 4,
  },
  nameChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: c.divider,
    marginRight: 8,
    marginVertical: 4,
  },
  nameChipActive: { backgroundColor: c.infoTint, borderWidth: 1, borderColor: c.info },
  nameChipText: { fontSize: 13, color: c.textSecondary },
  nameChipTextActive: { color: c.info, fontWeight: '600' },

  childRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  childChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: c.divider,
    marginRight: 8,
    marginVertical: 4,
  },
  childChipActive: { backgroundColor: c.infoTint, borderWidth: 1, borderColor: c.info },
  childChipText: { fontSize: 13, color: c.textSecondary },
  childChipTextActive: { color: c.info, fontWeight: '600' },

  warnText: {
    fontSize: 13,
    color: c.warning,
    backgroundColor: c.warmSoft,
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },

  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.successTint,
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  successEmoji: { fontSize: 24, marginRight: 8 },
  successText: { color: c.successText, fontWeight: '600', fontSize: 14 },

  primaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    backgroundColor: c.info,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.info, opacity: 0.25 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 6, color: c.info, opacity: 0.25 }),
        elevation: 3,
      },
    }),
  },
  primaryBtnDisabled: { backgroundColor: c.infoTint },
  primaryBtnText: { color: c.textInverse, fontSize: 16, fontWeight: '600' },
  secondaryBtn: { backgroundColor: c.divider },
  secondaryBtnText: { color: c.textPrimary },
});

const useStyles = createThemedStyles(makeStyles);
