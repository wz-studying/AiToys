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

interface AddAccountModalProps {
  visible: boolean;
  username: string;
  password: string;
  onChangeUsername: (value: string) => void;
  onChangePassword: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AddAccountModal({
  visible,
  username,
  password,
  onChangeUsername,
  onChangePassword,
  showPassword,
  onToggleShowPassword,
  loading,
  onCancel,
  onConfirm,
}: AddAccountModalProps) {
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
          <Text style={styles.modalTitle}>添加新账号</Text>
          <Text style={styles.modalSubTitle}>输入用户名和密码以登录</Text>

          <View style={styles.modalField}>
            <Text style={styles.modalFieldLabel}>用户名</Text>
            <TextInput
              style={styles.modalInputBare}
              placeholder="请输入用户名"
              placeholderTextColor={c.textTertiary}
              value={username}
              onChangeText={onChangeUsername}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />
          </View>

          <View style={styles.modalField}>
            <Text style={styles.modalFieldLabel}>密码</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="请输入密码"
                placeholderTextColor={c.textTertiary}
                value={password}
                onChangeText={onChangePassword}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity style={styles.eyeButton} onPress={onToggleShowPassword}>
                <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
              </TouchableOpacity>
            </View>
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
                <Text style={styles.modalConfirmText}>登录</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
