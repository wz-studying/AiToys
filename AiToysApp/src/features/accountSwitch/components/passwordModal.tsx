import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAccountSwitchStyles } from '../styles';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface PasswordModalProps {
  visible: boolean;
  title: string;
  subtitle: string;
  password: string;
  onChangePassword: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  loading: boolean;
  confirmText: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function PasswordModal({
  visible,
  title,
  subtitle,
  password,
  onChangePassword,
  showPassword,
  onToggleShowPassword,
  loading,
  confirmText,
  onCancel,
  onConfirm,
}: PasswordModalProps) {
  const styles = useAccountSwitchStyles();
  const c = useSemanticColors();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <TouchableOpacity style={styles.modalBackground} activeOpacity={1} onPress={onCancel} />
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalSubTitle}>{subtitle}</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              placeholder="请输入密码"
              placeholderTextColor={c.textTertiary}
              value={password}
              onChangeText={onChangePassword}
              secureTextEntry={!showPassword}
              autoFocus
              editable={!loading}
            />
            <TouchableOpacity style={styles.eyeButton} onPress={onToggleShowPassword}>
              <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={styles.modalCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalConfirmButton}
              onPress={onConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={c.textInverse} />
              ) : (
                <Text style={styles.modalConfirmText}>{confirmText}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
