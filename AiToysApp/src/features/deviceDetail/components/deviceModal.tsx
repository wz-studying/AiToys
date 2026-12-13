import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useDeviceDetailStyles } from '../styles';

interface DeviceModalProps {
  visible: boolean;
  title: string;
  description?: string;
  onRequestClose: () => void;
  children: React.ReactNode;
}

/** 设备详情页弹窗外壳：遮罩 + 居中卡片 + 标题 */
export function DeviceModal({
  visible,
  title,
  description,
  onRequestClose,
  children,
}: DeviceModalProps) {
  const styles = useDeviceDetailStyles();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <TouchableOpacity
          style={styles.modalOverlayBackdrop}
          activeOpacity={1}
          onPress={onRequestClose}
        />
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          {description ? <Text style={styles.modalDesc}>{description}</Text> : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface ModalActionsProps {
  cancelText?: string;
  confirmText: string;
  danger?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 弹窗底部双按钮：取消在左，确认在右 */
export function DeviceModalActions({
  cancelText = '取消',
  confirmText,
  danger = false,
  loading = false,
  disabled = false,
  onCancel,
  onConfirm,
}: ModalActionsProps) {
  const styles = useDeviceDetailStyles();
  const c = useSemanticColors();

  return (
    <View style={styles.modalActions}>
      <TouchableOpacity
        style={[styles.modalBtn, styles.modalBtnCancel]}
        onPress={onCancel}
        activeOpacity={0.7}
        disabled={disabled}
      >
        <Text style={styles.modalBtnCancelText}>{cancelText}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.modalBtn,
          danger ? styles.modalBtnDanger : styles.modalBtnConfirm,
          disabled && styles.modalBtnDisabled,
        ]}
        onPress={onConfirm}
        activeOpacity={0.7}
        disabled={disabled}
      >
        {loading ? (
          <ActivityIndicator size="small" color={c.textInverse} />
        ) : (
          <Text style={danger ? styles.modalBtnDangerText : styles.modalBtnConfirmText}>
            {confirmText}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
