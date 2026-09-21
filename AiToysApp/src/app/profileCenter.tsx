/**
 * 个人中心页面
 * 仅保留用户信息编辑功能
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, alert } from '@/store';

export default function ProfileCenterPage() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();

  // 昵称编辑弹窗
  const [showEditModal, setShowEditModal] = useState(false);
  const [editNickname, setEditNickname] = useState('');

  // 手机号编辑弹窗
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [editPhone, setEditPhone] = useState('');

  // 邮箱编辑弹窗
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [editEmail, setEditEmail] = useState('');

  // 保存昵称
  const handleSaveNickname = useCallback(async () => {
    if (!editNickname.trim()) {
      alert.show('提示', '昵称不能为空');
      return;
    }
    const success = await updateUser({ nickname: editNickname.trim() });
    if (success) {
      setShowEditModal(false);
    }
  }, [editNickname, updateUser]);

  // 保存手机号
  const handleSavePhone = useCallback(async () => {
    const success = await updateUser({ phone: editPhone.trim() || undefined });
    if (success) {
      setShowPhoneModal(false);
    }
  }, [editPhone, updateUser]);

  // 保存邮箱
  const handleSaveEmail = useCallback(async () => {
    const success = await updateUser({ email: editEmail.trim() || undefined });
    if (success) {
      setShowEmailModal(false);
    }
  }, [editEmail, updateUser]);

  // 打开昵称编辑弹窗
  const openEditModal = useCallback(() => {
    setEditNickname(user?.nickname || '');
    setShowEditModal(true);
  }, [user?.nickname]);

  // 打开手机号编辑弹窗
  const openPhoneModal = useCallback(() => {
    setEditPhone(user?.phone || '');
    setShowPhoneModal(true);
  }, [user?.phone]);

  // 打开邮箱编辑弹窗
  const openEmailModal = useCallback(() => {
    setEditEmail(user?.email || '');
    setShowEmailModal(true);
  }, [user?.email]);

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>个人中心</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 用户信息卡片 */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>👤</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.nickname || user?.username || '用户'}</Text>
            <Text style={styles.userMeta}>@{user?.username}</Text>
          </View>
          <TouchableOpacity style={styles.editButton} onPress={openEditModal}>
            <Text style={styles.editText}>编辑</Text>
          </TouchableOpacity>
        </View>

        {/* 账号信息 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>账号信息</Text>
          <View style={styles.infoCard}>
            <TouchableOpacity style={styles.infoItem} onPress={() => alert.show('提示', '用户名不可修改')}>
              <Text style={styles.infoLabel}>用户名</Text>
              <View style={styles.infoRight}>
                <Text style={styles.infoValue}>{user?.username || '-'}</Text>
                <Text style={styles.infoArrow}>›</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.infoItem} onPress={openPhoneModal}>
              <Text style={styles.infoLabel}>手机号</Text>
              <View style={styles.infoRight}>
                <Text style={styles.infoValue}>{user?.phone || '点击绑定'}</Text>
                <Text style={styles.infoArrow}>›</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.infoDivider} />
            <TouchableOpacity style={styles.infoItem} onPress={openEmailModal}>
              <Text style={styles.infoLabel}>邮箱</Text>
              <View style={styles.infoRight}>
                <Text style={styles.infoValue}>{user?.email || '点击绑定'}</Text>
                <Text style={styles.infoArrow}>›</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* 编辑昵称弹窗 */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setShowEditModal(false)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>修改昵称</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="请输入昵称"
              placeholderTextColor="#999"
              value={editNickname}
              onChangeText={setEditNickname}
              maxLength={20}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleSaveNickname}
              >
                <Text style={styles.modalConfirmText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 修改手机号弹窗 */}
      <Modal
        visible={showPhoneModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhoneModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setShowPhoneModal(false)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>绑定手机号</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="请输入手机号"
              placeholderTextColor="#999"
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowPhoneModal(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleSavePhone}
              >
                <Text style={styles.modalConfirmText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 修改邮箱弹窗 */}
      <Modal
        visible={showEmailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmailModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setShowEmailModal(false)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>绑定邮箱</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="请输入邮箱"
              placeholderTextColor="#999"
              value={editEmail}
              onChangeText={setEditEmail}
              keyboardType="email-address"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowEmailModal(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleSaveEmail}
              >
                <Text style={styles.modalConfirmText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 36,
  },
  scrollContent: {
    padding: 12,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 28,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  userMeta: {
    fontSize: 13,
    color: '#999',
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    color: '#999',
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F5F5F5',
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 15,
    color: '#666',
  },
  infoRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoValue: {
    fontSize: 15,
    color: '#333',
  },
  infoArrow: {
    fontSize: 16,
    color: '#CCC',
    marginLeft: 6,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxWidth: 340,
    zIndex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 8,
  },
  modalCancelButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginRight: 8,
  },
  modalCancelText: {
    fontSize: 15,
    color: '#666',
  },
  modalConfirmButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#007AFF',
    marginLeft: 8,
  },
  modalConfirmText: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '600',
  },
});
