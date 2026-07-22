/**
 * 儿童档案页（查看 + 编辑双模式）
 * 路由：/children/profile?id={childId}
 *
 * 字段：
 *  - childName 姓名（必填）
 *  - birthDate 出生日期（不能晚于今天）
 *  - gender 性别（1男 2女 3其他）
 *  - personality 性格 / 爱好
 *  - preferredVoice 偏好音色
 *  - wakeWord 唤醒词
 *  - emotionAlertEnabled 情绪预警推送
 *  - avatar 头像
 *
 * 所有 hook 顺序固定、集中声明
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Pressable,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  childApi,
  formatAge,
  getGenderLabel,
  getVoiceLabel,
  VOICE_OPTIONS,
  type ChildDetail,
  type ChildGender,
  type ChildStatus,
  type UpdateChildRequest,
} from '@/api/child';
import { useChildStore, alert as dialog } from '@/store';

// ⚠️ 项目里没有 expo-image-picker。Web 端用隐藏的 <input type="file">
// RN 端走 prompt 输入 URL（最简策略，不依赖额外原生模块）

const GENDERS: { value: ChildGender; label: string; emoji: string }[] = [
  { value: 1, label: '男', emoji: '👦' },
  { value: 2, label: '女', emoji: '👧' },
  { value: 3, label: '其他', emoji: '🧒' },
];

const STATUS_META: Record<ChildStatus, { label: string; color: string; bg: string }> = {
  1: { label: '正常', color: '#34C759', bg: '#DFF7E0' },
  2: { label: '临时停用', color: '#FF9500', bg: '#FFF1E0' },
  3: { label: '归档', color: '#9AA3B2', bg: '#F1F3F5' },
};

interface FormState {
  childName: string;
  birthDate: string;
  gender: ChildGender | undefined;
  personality: string;
  avatar: string;
  preferredVoice: ChildDetail['preferredVoice'];
  wakeWord: string;
  emotionAlertEnabled: boolean;
  status: ChildStatus;
}

const EMPTY_FORM: FormState = {
  childName: '',
  birthDate: '',
  gender: undefined,
  personality: '',
  avatar: '',
  preferredVoice: 'gentle_sister',
  wakeWord: '小伴小伴',
  emotionAlertEnabled: true,
  status: 1,
};

export default function ChildProfilePage() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const childId = Number((params as any).id);
  const { fetchChildren, selectChild } = useChildStore();

  // ===== 全部 hook =====
  const [detail, setDetail] = useState<ChildDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  // 文件选择器的 ref (仅 web)
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ===== 拉取详情 =====
  const loadDetail = useCallback(async () => {
    if (!childId || Number.isNaN(childId)) return;
    setLoading(true);
    try {
      const data: any = await childApi.getChild(childId);
      // 后端返回格式兼容：可能在 data.data
      const d: ChildDetail = (data?.data as ChildDetail) || (data as ChildDetail);
      if (d && d.id) {
        setDetail(d);
        setForm({
          childName: d.childName || '',
          birthDate: d.birthDate || '',
          gender: d.gender,
          personality: d.personality || '',
          avatar: d.avatar || '',
          preferredVoice: d.preferredVoice ?? 'gentle_sister',
          wakeWord: d.wakeWord || '小伴小伴',
          emotionAlertEnabled: !!d.emotionAlertEnabled,
          status: d.status,
        });
      }
    } catch (e: any) {
      dialog.alert('错误', e?.message || '加载儿童档案失败');
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  // ===== 字段更新 =====
  const setField = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      if (formError) setFormError('');
    },
    [formError]
  );

  // ===== 校验 =====
  const validate = useCallback((): string => {
    if (!form.childName.trim()) return '姓名不能为空';
    if (form.birthDate) {
      const bd = new Date(form.birthDate);
      if (Number.isNaN(bd.getTime())) return '出生日期格式不正确（YYYY-MM-DD）';
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (bd.getTime() > today.getTime()) return '出生日期不能晚于今天';
    }
    return '';
  }, [form]);

  // ===== 保存 =====
  const handleSave = useCallback(async () => {
    const err = validate();
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    try {
      const payload: UpdateChildRequest = {
        id: childId,
        childName: form.childName.trim(),
        birthDate: form.birthDate || undefined,
        gender: form.gender,
        personality: form.personality.trim() || undefined,
        avatar: form.avatar || undefined,
        preferredVoice: form.preferredVoice,
        wakeWord: form.wakeWord.trim() || undefined,
        emotionAlertEnabled: form.emotionAlertEnabled ? 1 : 0,
        status: form.status,
      };
      // 后端 update 接口
      await childApi.updateChild(payload as any);
      dialog.alert('提示', '保存成功');
      await fetchChildren();
      await selectChild(childId);
      await loadDetail();
      setEditing(false);
    } catch (e: any) {
      setFormError(e?.message || '保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  }, [childId, form, validate, fetchChildren, selectChild, loadDetail]);

  // ===== 取消 =====
  const handleCancel = useCallback(() => {
    setEditing(false);
    if (detail) {
      setForm({
        childName: detail.childName || '',
        birthDate: detail.birthDate || '',
        gender: detail.gender,
        personality: detail.personality || '',
        avatar: detail.avatar || '',
        preferredVoice: detail.preferredVoice ?? 'gentle_sister',
        wakeWord: detail.wakeWord || '小伴小伴',
        emotionAlertEnabled: !!detail.emotionAlertEnabled,
        status: detail.status,
      });
    }
    setFormError('');
  }, [detail]);

  // ===== 头像选择（Web 走隐藏 input；RN 走 prompt 输入 URL）=====
  const pickAvatar = useCallback(() => {
    if (!editing) return;
    if (Platform.OS === 'web') {
      fileInputRef.current?.click();
      return;
    }
    // RN 端：用内置 Alert 输入图片 URL
    // 直接弹一个简易的 prompt（用我们自己的 dialog 不可行，因为 input 限制）
    // 这里给一个最简单的退化方案：把焦点切到头像 URL 输入框
    dialog.alert(
      '更换头像',
      '请在下方"头像链接"输入框中粘贴图片 URL（http://...）',
      [{ text: '好的' }]
    );
  }, [editing]);

  const onWebFileChange = useCallback(
    async (e: any) => {
      const file = e?.target?.files?.[0];
      if (!file) return;
      const localUrl = URL.createObjectURL(file);
      setField('avatar', localUrl);
      const url = await childApi.uploadAvatar(file);
      if (url) setField('avatar', url);
    },
    [setField]
  );

  // ===== 派生 =====
  const ageText = form.birthDate ? formatAge(form.birthDate) : '未填生日';
  const genderText = getGenderLabel(form.gender);
  const statusMeta = STATUS_META[form.status] || STATUS_META[1];
  const voiceText = getVoiceLabel(form.preferredVoice);

  // ===== 渲染 =====
  if (loading) {
    return (
      <View style={styles.fullCenter}>
        <ActivityIndicator color="#007AFF" size="large" />
        <Text style={styles.loadingText}>加载档案中...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.fullCenter}>
        <Text style={styles.emptyEmoji}>😢</Text>
        <Text style={styles.emptyText}>未找到该儿童档案</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryBtnText}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>儿童档案</Text>
        {!editing ? (
          <TouchableOpacity
            onPress={() => setEditing(true)}
            hitSlop={10}
            style={styles.editIconBtn}
          >
            <Text style={styles.editIcon}>✏️</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* 信息卡 */}
        <View style={styles.heroCard}>
          <TouchableOpacity onPress={pickAvatar} disabled={!editing}>
            <View style={styles.bigAvatar}>
              {form.avatar ? (
                <Image source={{ uri: form.avatar }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.bigAvatarEmoji}>👶</Text>
              )}
              {editing ? (
                <View style={styles.avatarOverlay}>
                  <Text style={styles.avatarOverlayText}>更换</Text>
                </View>
              ) : null}
            </View>
            {Platform.OS === 'web' && editing ? (
              <input
                ref={fileInputRef as any}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={onWebFileChange as any}
              />
            ) : null}
          </TouchableOpacity>

          {editing ? (
            <TextInput
              style={styles.heroNameInput}
              value={form.childName}
              onChangeText={(v) => setField('childName', v)}
              placeholder="请输入姓名"
              placeholderTextColor="#9AA3B2"
              maxLength={20}
            />
          ) : (
            <Text style={styles.heroName}>{form.childName}</Text>
          )}

          <View style={styles.heroMetaRow}>
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>{ageText}</Text>
            </View>
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>{genderText}</Text>
            </View>
            {form.personality ? (
              <View style={[styles.metaPill, styles.metaPillAccent]}>
                <Text style={[styles.metaPillText, styles.metaPillAccentText]}>
                  {form.personality}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: statusMeta.color }]}
            />
            <Text style={[styles.statusText, { color: statusMeta.color }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        {/* 字段列表 */}
        <View style={styles.formCard}>
          {/* 出生日期 */}
          <Field
            label="出生日期"
            required
            editing={editing}
            displayValue={
              form.birthDate
                ? new Date(form.birthDate).toLocaleDateString('zh-CN')
                : '未填写'
            }
          >
            {editing && (
              <TextInput
                style={styles.input}
                value={form.birthDate}
                onChangeText={(v) => setField('birthDate', v)}
                placeholder="YYYY-MM-DD（如 2020-05-12）"
                placeholderTextColor="#9AA3B2"
                keyboardType="numbers-and-punctuation"
              />
            )}
          </Field>

          {/* 性别 */}
          <Field label="性别" editing={editing} displayValue={genderText}>
            {editing && (
              <View style={styles.optionRow}>
                {GENDERS.map((g) => (
                  <Pressable
                    key={g.value}
                    onPress={() => setField('gender', g.value)}
                    style={[
                      styles.optionChip,
                      form.gender === g.value && styles.optionChipActive,
                    ]}
                  >
                    <Text style={styles.optionEmoji}>{g.emoji}</Text>
                    <Text
                      style={[
                        styles.optionText,
                        form.gender === g.value && styles.optionTextActive,
                      ]}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Field>

          {/* 性格 / 爱好 */}
          <Field
            label="性格 / 爱好"
            editing={editing}
            displayValue={form.personality || '未填写'}
          >
            {editing && (
              <TextInput
                style={[styles.input, { minHeight: 60 }]}
                value={form.personality}
                onChangeText={(v) => setField('personality', v)}
                placeholder="如：活泼好动，喜欢恐龙"
                placeholderTextColor="#9AA3B2"
                multiline
                maxLength={100}
              />
            )}
          </Field>

          {/* 唤醒词 */}
          <Field
            label="唤醒词"
            editing={editing}
            displayValue={form.wakeWord || '小伴小伴'}
          >
            {editing && (
              <TextInput
                style={styles.input}
                value={form.wakeWord}
                onChangeText={(v) => setField('wakeWord', v)}
                placeholder="如：小伴小伴"
                placeholderTextColor="#9AA3B2"
                maxLength={20}
              />
            )}
          </Field>

          {/* 偏好音色 */}
          <Field
            label="偏好音色"
            editing={editing}
            displayValue={voiceText}
          >
            {editing && (
              <View style={styles.voiceGrid}>
                {VOICE_OPTIONS.map((v) => (
                  <Pressable
                    key={v.value}
                    onPress={() => setField('preferredVoice', v.value)}
                    style={[
                      styles.voiceChip,
                      form.preferredVoice === v.value && styles.voiceChipActive,
                    ]}
                  >
                    <Text style={styles.voiceEmoji}>{v.emoji}</Text>
                    <Text
                      style={[
                        styles.voiceLabel,
                        form.preferredVoice === v.value && styles.voiceLabelActive,
                      ]}
                    >
                      {v.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Field>

          {/* 情绪预警 */}
          <Field
            label="情绪预警推送"
            editing={editing}
            displayValue={form.emotionAlertEnabled ? '已开启 ✅' : '已关闭 ❌'}
          >
            {editing && (
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>
                  {form.emotionAlertEnabled
                    ? '当设备检测到情绪异常时通知家长'
                    : '已关闭，家长收不到情绪预警'}
                </Text>
                <Pressable
                  onPress={() =>
                    setField('emotionAlertEnabled', !form.emotionAlertEnabled)
                  }
                  style={[
                    styles.switch,
                    form.emotionAlertEnabled && styles.switchOn,
                  ]}
                >
                  <View
                    style={[
                      styles.switchThumb,
                      form.emotionAlertEnabled && styles.switchThumbOn,
                    ]}
                  />
                </Pressable>
              </View>
            )}
          </Field>

          {/* 状态 */}
          <Field
            label="档案状态"
            editing={editing}
            displayValue={statusMeta.label}
          >
            {editing && (
              <View style={styles.optionRow}>
                {([1, 2, 3] as ChildStatus[]).map((s) => {
                  const m = STATUS_META[s];
                  return (
                    <Pressable
                      key={s}
                      onPress={() => setField('status', s)}
                      style={[
                        styles.optionChip,
                        form.status === s && {
                          backgroundColor: m.bg,
                          borderColor: m.color,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          form.status === s && { color: m.color },
                        ]}
                      >
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </Field>

          {/* 头像 URL（编辑模式下兜底输入） */}
          {editing ? (
            <Field
              label="头像链接"
              editing={editing}
              displayValue={form.avatar || '未填写'}
            >
              <TextInput
                style={styles.input}
                value={form.avatar}
                onChangeText={(v) => setField('avatar', v)}
                placeholder="粘贴图片 URL（点击上方头像也可上传）"
                placeholderTextColor="#9AA3B2"
                autoCapitalize="none"
              />
            </Field>
          ) : null}

          {/* 错误 */}
          {formError ? (
            <Text style={styles.formError}>{formError}</Text>
          ) : null}
        </View>

        <Text style={styles.tipText}>
          💡 点击右上角 ✏️ 进入编辑模式，修改后请保存
        </Text>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* 编辑模式底部按钮 */}
      {editing ? (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.footerBtn, styles.footerCancel]}
            onPress={handleCancel}
            disabled={saving}
          >
            <Text style={styles.footerCancelText}>取消</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.footerBtn,
              styles.footerSave,
              saving && styles.footerSaveDisabled,
            ]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.footerSaveText}>保存</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

// ============== 字段行组件 ==============
function Field({
  label,
  required,
  editing,
  displayValue,
  children,
}: {
  label: string;
  required?: boolean;
  editing: boolean;
  displayValue: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.required}>*</Text> : null}
      </Text>
      {editing ? (
        children
      ) : (
        <Text style={styles.fieldValue} numberOfLines={2}>
          {displayValue}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F2F4F7',
  },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#0F172A', marginBottom: 16, fontWeight: '600' },
  primaryBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F2F4F7',
  },
  backArrow: { fontSize: 28, color: '#0F172A', lineHeight: 28 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#0F172A' },
  editIconBtn: { width: 32, alignItems: 'flex-end' },
  editIcon: { fontSize: 18 },

  scrollContent: { paddingHorizontal: 16, paddingBottom: 24 },

  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
      },
    }),
  },
  bigAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF1E8',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImage: { width: 88, height: 88 },
  bigAvatarEmoji: { fontSize: 44 },
  avatarOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingVertical: 4,
  },
  avatarOverlayText: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },

  heroName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
  },
  heroNameInput: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#007AFF',
    paddingVertical: 4,
    minWidth: 120,
    textAlign: 'center',
  },

  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 8,
  },
  metaPill: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginHorizontal: 3,
    marginVertical: 3,
  },
  metaPillText: { fontSize: 12, color: '#6B7280' },
  metaPillAccent: { backgroundColor: '#FFF1E8' },
  metaPillAccentText: { color: '#FF9500' },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 8,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  statusText: { fontSize: 12, fontWeight: '600' },

  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    ...Platform.select({
      web: { boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
      },
    }),
  },
  fieldRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  fieldLabel: {
    fontSize: 13,
    color: '#9AA3B2',
    marginBottom: 6,
  },
  required: { color: '#FF3B30', marginLeft: 2 },
  fieldValue: {
    fontSize: 15,
    color: '#0F172A',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    textAlignVertical: 'top',
  },

  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    marginRight: 8,
    marginVertical: 4,
  },
  optionChipActive: {
    backgroundColor: '#E8F2FF',
    borderColor: '#007AFF',
  },
  optionEmoji: { fontSize: 16, marginRight: 4 },
  optionText: { fontSize: 13, color: '#6B7280' },
  optionTextActive: { color: '#007AFF', fontWeight: '600' },

  voiceGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  voiceChip: {
    alignItems: 'center',
    width: '23%',
    paddingVertical: 8,
    marginRight: '2%',
    marginVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  voiceChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E8F2FF',
  },
  voiceEmoji: { fontSize: 22, marginBottom: 2 },
  voiceLabel: { fontSize: 11, color: '#6B7280' },
  voiceLabelActive: { color: '#007AFF', fontWeight: '600' },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 13,
    color: '#6B7280',
    flex: 1,
    marginRight: 12,
  },
  switch: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E5E7EB',
    padding: 2,
    justifyContent: 'center',
  },
  switchOn: { backgroundColor: '#34C759' },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
  },
  switchThumbOn: { transform: [{ translateX: 18 }] },

  formError: {
    color: '#FF3B30',
    fontSize: 13,
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  tipText: {
    marginTop: 16,
    color: '#9AA3B2',
    fontSize: 12,
    textAlign: 'center',
  },

  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  footerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  footerCancel: {
    backgroundColor: '#F3F4F6',
  },
  footerCancelText: { color: '#0F172A', fontSize: 16, fontWeight: '600' },
  footerSave: {
    backgroundColor: '#007AFF',
  },
  footerSaveDisabled: { backgroundColor: '#A6CFFF' },
  footerSaveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});