import React from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';

import type { AccountRecord } from '@/api/authApi';
import { useAccountSwitchStyles } from '../styles';

interface DeleteConfirmModalProps {
  record: AccountRecord | null;
  clearLocalData: boolean;
  onToggleClearLocalData: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  record,
  clearLocalData,
  onToggleClearLocalData,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const styles = useAccountSwitchStyles();

  return (
    <Modal visible={!!record} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackground} activeOpacity={1} onPress={onCancel} />
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>删除账号记录</Text>
          <Text style={styles.confirmMessage}>
            确定要删除账号「{record?.nickname || record?.username}
            」的本机登录记录吗？{'\n'}
            仅会从本机历史中移除，不会注销账号本身。
          </Text>
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={onToggleClearLocalData}
            activeOpacity={0.7}
          >
            <View style={[styles.modalCheckbox, clearLocalData && styles.modalCheckboxSelected]}>
              {clearLocalData ? <Text style={styles.checkboxTick}>✓</Text> : null}
            </View>
            <View style={styles.checkboxTextWrap}>
              <Text style={styles.checkboxLabel}>同时清除该账号在本机的本地数据</Text>
              <Text style={styles.checkboxSubLabel}>
                包括该账号相关的儿童档案、通知、聊天等运行时缓存
              </Text>
            </View>
          </TouchableOpacity>
          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.modalCancelButton} onPress={onCancel}>
              <Text style={styles.modalCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalConfirmButton, styles.dangerButton]}
              onPress={onConfirm}
            >
              <Text style={styles.modalConfirmText}>删除</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
