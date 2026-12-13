import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import {
  childApi,
  type ChildDetail,
  type ChildGender,
  type ChildStatus,
  type UpdateChildRequest,
} from '@/api/childApi';
import { useChildStore, alert as dialog } from '@/store';

export interface ChildFormState {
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

function formOf(d: ChildDetail): ChildFormState {
  return {
    childName: d.childName || '',
    birthDate: d.birthDate || '',
    gender: d.gender,
    personality: d.personality || '',
    avatar: d.avatar || '',
    preferredVoice: d.preferredVoice ?? 'gentle_sister',
    wakeWord: d.wakeWord || '小伴小伴',
    emotionAlertEnabled: !!d.emotionAlertEnabled,
    status: d.status,
  };
}

const EMPTY_FORM: ChildFormState = {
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

/** 儿童档案编辑：加载、校验、保存、头像上传 */
export function useChildProfile(childId: number) {
  const { fetchChildren, selectChild } = useChildStore();

  const [detail, setDetail] = useState<ChildDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ChildFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDetail = useCallback(async () => {
    if (!childId || Number.isNaN(childId)) return;
    setLoading(true);
    try {
      const data = await childApi.getChild(childId);
      const d = (data as unknown as { data?: ChildDetail }).data ?? (data as unknown as ChildDetail);
      if (d && d.id) {
        setDetail(d);
        setForm(formOf(d));
      }
    } catch (e) {
      dialog.alert('错误', e instanceof Error ? e.message : '加载儿童档案失败');
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const setField = useCallback(
    <K extends keyof ChildFormState>(key: K, value: ChildFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setFormError('');
    },
    [],
  );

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

  const save = useCallback(async () => {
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
      await childApi.updateChild(payload);
      dialog.alert('提示', '保存成功');
      await fetchChildren();
      await selectChild(childId);
      await loadDetail();
      setEditing(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : '保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  }, [childId, form, validate, fetchChildren, selectChild, loadDetail]);

  const cancel = useCallback(() => {
    setEditing(false);
    if (detail) setForm(formOf(detail));
    setFormError('');
  }, [detail]);

  const pickAvatar = useCallback(() => {
    if (!editing) return;
    if (Platform.OS === 'web') {
      fileInputRef.current?.click();
      return;
    }
    dialog.alert('更换头像', '请在下方"头像链接"输入框中粘贴图片 URL（http://...）');
  }, [editing]);

  const onWebFileChange = useCallback(
    async (e: { target?: { files?: FileList | null } }) => {
      const file = e?.target?.files?.[0];
      if (!file) return;
      setField('avatar', URL.createObjectURL(file));
      const url = await childApi.uploadAvatar(file);
      if (url) setField('avatar', url);
    },
    [setField],
  );

  return {
    detail,
    loading,
    saving,
    editing,
    setEditing,
    form,
    setField,
    formError,
    fileInputRef,
    save,
    cancel,
    pickAvatar,
    onWebFileChange,
  };
}
