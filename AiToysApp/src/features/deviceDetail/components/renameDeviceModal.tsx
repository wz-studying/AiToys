import React from 'react';
import { TextInput } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useDeviceDetailStyles } from '../styles';
import { DeviceModal, DeviceModalActions } from './deviceModal';

interface RenameDeviceModalProps {
  visible: boolean;
  value: string;
  onChange: (value: string) => void;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RenameDeviceModal({
  visible,
  value,
  onChange,
  loading,
  onCancel,
  onConfirm,
}: RenameDeviceModalProps) {
  const styles = useDeviceDetailStyles();
  const c = useSemanticColors();

  return (
    <DeviceModal
      visible={visible}
      title="编辑设备名称"
      onRequestClose={onCancel}
    >
      <TextInput
        style={styles.modalInput}
        value={value}
        onChangeText={onChange}
        placeholder="请输入设备名称"
        placeholderTextColor={c.textTertiary}
        maxLength={20}
        autoFocus
        editable={!loading}
      />
      <DeviceModalActions
        confirmText="保存"
        loading={loading}
        disabled={loading}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </DeviceModal>
  );
}
