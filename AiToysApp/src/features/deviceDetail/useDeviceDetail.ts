import { useCallback, useMemo, useState } from 'react';
import { Alert, Clipboard, Platform } from 'react-native';
import { useRouter } from 'expo-router';

import type { DeviceDetail } from '@/api/deviceApi';
import { useDeviceStore } from '@/store/useDeviceStore';
import { toast } from '@/store/useToastStore';
import { estimateRemainingHours, resolveDeviceView } from './model';

export type RenameStep = 'idle' | 'editing';
export type UnbindStep = 'idle' | 'confirm' | 'typing_name' | 'typing_code';

/** 解绑时的二次校验验证码 */
const UNBIND_CODE = '0000';

export function useDeviceDetail(device: DeviceDetail | null) {
  const router = useRouter();
  const updateDevice = useDeviceStore((s) => s.updateDevice);
  const unbindDevice = useDeviceStore((s) => s.unbindDevice);
  const isSubmitting = useDeviceStore((s) => s.isSubmitting);

  const view = useMemo(() => (device ? resolveDeviceView(device) : null), [device]);
  const remainingHours = useMemo(
    () => (view ? estimateRemainingHours(view.batteryLevel) : 0),
    [view],
  );

  const [renameStep, setRenameStep] = useState<RenameStep>('idle');
  const [newName, setNewName] = useState('');
  const [unbindStep, setUnbindStep] = useState<UnbindStep>('idle');
  const [unbindNameInput, setUnbindNameInput] = useState('');
  const [unbindCode, setUnbindCode] = useState('');

  const goBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile');
  }, [router]);

  const copyText = useCallback((text: string, label: string) => {
    if (Platform.OS === 'web') {
      const nav = (globalThis as { navigator?: { clipboard?: { writeText?: (s: string) => void } } })
        .navigator;
      nav?.clipboard?.writeText?.(text);
    } else {
      Clipboard.setString(text);
    }
    Alert.alert('已复制', `${label}已复制到剪贴板`);
  }, []);

  const openRename = useCallback(() => {
    if (!view) return;
    setNewName(view.deviceName);
    setRenameStep('editing');
  }, [view]);

  const cancelRename = useCallback(() => {
    setRenameStep('idle');
    setNewName('');
  }, []);

  const saveName = useCallback(async () => {
    if (!view) return;
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.warning('设备名称不能为空');
      return;
    }
    if (trimmed === view.deviceName) {
      cancelRename();
      return;
    }
    const ok = await updateDevice({ id: view.id, deviceName: trimmed });
    if (!ok) {
      toast.error('保存失败，请重试');
      return;
    }
    toast.success('设备名称已更新');
    cancelRename();
  }, [view, newName, updateDevice, cancelRename]);

  const reconnect = useCallback(() => {
    router.push('/devices/bind');
  }, [router]);

  const openUnbind = useCallback(() => setUnbindStep('confirm'), []);

  const cancelUnbind = useCallback(() => {
    setUnbindStep('idle');
    setUnbindNameInput('');
    setUnbindCode('');
  }, []);

  const confirmUnbindIntro = useCallback(() => setUnbindStep('typing_name'), []);

  const submitUnbindName = useCallback(() => {
    if (!view) return;
    if (unbindNameInput.trim() !== view.deviceName) {
      toast.error('设备名称不匹配，请重新输入');
      return;
    }
    setUnbindStep('typing_code');
  }, [unbindNameInput, view]);

  const submitUnbindCode = useCallback(async () => {
    if (!view) return;
    if (unbindCode.trim() !== UNBIND_CODE) {
      toast.error(`验证码错误，请输入 ${UNBIND_CODE}`);
      return;
    }
    const ok = await unbindDevice(view.id);
    if (!ok) {
      const errMsg = useDeviceStore.getState().error ?? '';
      if (/网络|network|fetch|timeout/i.test(errMsg)) toast.error('网络连接失败，请重试');
      else if (/offline|离线/i.test(errMsg)) toast.error('设备离线，请确保设备在线后重试');
      else toast.error('解绑失败，请重试');
      cancelUnbind();
      return;
    }
    toast.success('设备已解绑');
    cancelUnbind();
    setTimeout(() => router.replace('/(tabs)'), 1200);
  }, [view, unbindCode, unbindDevice, cancelUnbind, router]);

  return {
    view,
    remainingHours,
    isSubmitting,
    goBack,
    copyText,
    reconnect,
    renameStep,
    newName,
    setNewName,
    openRename,
    cancelRename,
    saveName,
    unbindStep,
    unbindNameInput,
    setUnbindNameInput,
    unbindCode,
    setUnbindCode,
    openUnbind,
    cancelUnbind,
    confirmUnbindIntro,
    submitUnbindName,
    submitUnbindCode,
  };
}
