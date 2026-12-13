import React from 'react';
import { TextInput, Text, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useDeviceDetailStyles } from '../styles';
import { DeviceModal, DeviceModalActions } from './deviceModal';

interface UnbindModalsProps {
  step: 'idle' | 'confirm' | 'typing_name' | 'typing_code';
  deviceName: string;
  nameInput: string;
  onChangeNameInput: (value: string) => void;
  codeInput: string;
  onChangeCodeInput: (value: string) => void;
  loading: boolean;
  onCancel: () => void;
  onConfirmIntro: () => void;
  onSubmitName: () => void;
  onSubmitCode: () => void;
}

export function UnbindModals({
  step,
  deviceName,
  nameInput,
  onChangeNameInput,
  codeInput,
  onChangeCodeInput,
  loading,
  onCancel,
  onConfirmIntro,
  onSubmitName,
  onSubmitCode,
}: UnbindModalsProps) {
  const styles = useDeviceDetailStyles();
  const c = useSemanticColors();

  return (
    <>
      <DeviceModal
        visible={step === 'confirm'}
        title="确定要解绑吗？"
        description="解绑后小智将无法正常使用，相关数据也会丢失。"
        onRequestClose={onCancel}
      >
        <DeviceModalActions
          confirmText="继续"
          danger
          onCancel={onCancel}
          onConfirm={onConfirmIntro}
        />
      </DeviceModal>

      <DeviceModal
        visible={step === 'typing_name'}
        title="请输入设备名称"
        onRequestClose={onCancel}
      >
        <Text style={styles.modalDesc}>请输入 "{deviceName}" 以确认解绑</Text>
        <TextInput
          style={styles.modalInput}
          value={nameInput}
          onChangeText={onChangeNameInput}
          placeholder="请输入设备名称"
          placeholderTextColor={c.textTertiary}
          autoFocus
          editable={!loading}
        />
        <DeviceModalActions
          confirmText="下一步"
          danger
          loading={loading}
          disabled={loading}
          onCancel={onCancel}
          onConfirm={onSubmitName}
        />
      </DeviceModal>

      <DeviceModal
        visible={step === 'typing_code'}
        title="请输入验证码"
        description="验证码已发送，请输入 0000 完成解绑"
        onRequestClose={onCancel}
      >
        <TextInput
          style={styles.modalInput}
          value={codeInput}
          onChangeText={onChangeCodeInput}
          placeholder="请输入验证码"
          placeholderTextColor={c.textTertiary}
          keyboardType="number-pad"
          maxLength={4}
          autoFocus
          editable={!loading}
        />
        <DeviceModalActions
          confirmText="确认解绑"
          danger
          loading={loading}
          disabled={loading}
          onCancel={onCancel}
          onConfirm={onSubmitCode}
        />
      </DeviceModal>
    </>
  );
}
