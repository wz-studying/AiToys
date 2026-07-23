/**
 * 我的 Tab
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, useChildStore, useAlertStore, usePointsStore, alert as dialog } from '@/store';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isLoggedIn, initialize, logout, changePassword, deactivateAccount } = useAuthStore();
  const { children, fetchChildren } = useChildStore();
  const { alerts, fetchAlerts } = useAlertStore();
  const { account: pointsAccount, fetchAccount: fetchPoints } = usePointsStore();

  const [unread, setUnread] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  // 修改密码弹窗
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchChildren();
      fetchAlerts();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    setUnread(alerts.filter(a => !a.isRead).length);
  }, [alerts]);

  // 加载积分
  useEffect(() => {
    if (children.length > 0) {
      fetchPoints(children[0].id);
    }
  }, [children]);

  // 修改密码
  const handleChangePassword = async () => {
    if (!oldPassword) {
      dialog.show('提示', '请输入原密码');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      dialog.show('提示', '新密码至少6个字符');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      dialog.show('提示', '两次密码输入不一致');
      return;
    }

    const success = await changePassword(oldPassword, newPassword);
    if (success) {
      setShowPasswordModal(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      dialog.show('成功', '密码已修改');
    } else {
      dialog.show('修改失败', '请检查原密码是否正确');
    }
  };

  // 退出登录
  const handleLogout = () => {
    setShowSettings(false);
    dialog.confirm('退出登录', '确定要退出当前账号吗？', async () => {
      await logout();
      router.replace('/Login');
    });
  };

  // 注销账号
  const handleDeactivate = () => {
    setShowSettings(false);
    dialog.confirm('注销账号', '注销后将删除您的所有数据，且无法恢复。确定要注销吗？', async () => {
      const ok = await deactivateAccount();
      if (ok) {
        router.replace('/Login');
      }
    });
  };

  // 设置菜单
  const settingsMenuItems = [
    {
      icon: '🔑',
      title: '修改密码',
      onPress: () => {
        setShowSettings(false);
        setShowPasswordModal(true);
      },
    },
    {
      icon: '🔄',
      title: '切换账号',
      onPress: () => {
        setShowSettings(false);
        router.push('/AccountSwitch');
      },
    },
    {
      icon: '🚪',
      title: '退出登录',
      onPress: handleLogout,
    },
    {
      icon: '🗑️',
      title: '注销账号',
      onPress: handleDeactivate,
      danger: true,
    },
  ];

  // 主菜单列表
  const menuItems = [
    {
      icon: '⭐',
      title: '我的积分',
      subTitle: `可用 ${pointsAccount?.availablePoints ?? 0} 积分`,
      route: '/points',
    },
    {
      icon: '👶',
      title: '儿童管理',
      subTitle: `${children.length} 个档案`,
      route: '/ChildManage',
    },
    {
      icon: '📱',
      title: '我的设备',
      subTitle: '绑定/解绑设备',
      route: '/DeviceBind',
    },
    {
      icon: '📊',
      title: '成长周报',
      subTitle: '查看本周数据',
      route: '/reports/weekly',
    },
    {
      icon: '🏅',
      title: '勋章墙',
      subTitle: '已解锁成就',
      route: '/MedalWall',
    },
    {
      icon: '🔔',
      title: '预警通知',
      subTitle: unread > 0 ? `${unread} 条未读` : '暂无未读',
      route: '/alerts',
      badge: unread,
    },
  ];

  if (!isLoggedIn) {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.notLoggedCard}>
            <Text style={styles.notLoggedEmoji}>👋</Text>
            <Text style={styles.notLoggedTitle}>欢迎使用 AiToys</Text>
            <Text style={styles.notLoggedDesc}>登录后可管理儿童档案和设备</Text>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => router.push('/Login')}
            >
              <Text style={styles.loginButtonText}>登录 / 注册</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 用户卡片 */}
        <TouchableOpacity
          style={styles.userCard}
          onPress={() => router.push('/ProfileCenter')}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>👤</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.nickname || user?.username || '用户'}</Text>
            <Text style={styles.userMeta}>@{user?.username}</Text>
          </View>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>

        {/* 数据统计卡片 */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{children.length}</Text>
            <Text style={styles.statLabel}>儿童档案</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {children.reduce((sum, c) => sum + (c.boundDevices || 0), 0)}
            </Text>
            <Text style={styles.statLabel}>绑定设备</Text>
          </View>
        </View>

        {/* 菜单列表 */}
        <View style={styles.menuList}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => router.push(item.route as any)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubTitle}>{item.subTitle}</Text>
              </View>
              {item.badge && item.badge > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.badge > 99 ? '99+' : item.badge}</Text>
                </View>
              ) : (
                <Text style={styles.menuArrow}>›</Text>
              )}
            </TouchableOpacity>
          ))}

          {/* 分隔 */}
          <View style={styles.menuDivider} />

          {/* 设置入口 */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowSettings(true)}
          >
            <Text style={styles.menuIcon}>⚙️</Text>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>设置</Text>
              <Text style={styles.menuSubTitle}>账号与安全</Text>
            </View>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* 版本信息 */}
        <Text style={styles.version}>AiToys v1.0.0</Text>
      </ScrollView>

      {/* 设置弹窗 */}
      <Modal
        visible={showSettings}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSettings(false)}
      >
        <TouchableOpacity
          style={styles.settingsOverlay}
          activeOpacity={1}
          onPress={() => setShowSettings(false)}
        >
          <View style={styles.settingsSheet}>
            <View style={styles.settingsHandle} />
            <Text style={styles.settingsTitle}>设置</Text>
            {settingsMenuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.settingsItem}
                onPress={item.onPress}
              >
                <Text style={styles.settingsIcon}>{item.icon}</Text>
                <Text style={[styles.settingsText, item.danger && styles.dangerText]}>
                  {item.title}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.settingsCancelBtn}
              onPress={() => setShowSettings(false)}
            >
              <Text style={styles.settingsCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 修改密码弹窗 */}
      <Modal
        visible={showPasswordModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setShowPasswordModal(false)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>修改密码</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="请输入原密码"
              placeholderTextColor="#999"
              value={oldPassword}
              onChangeText={setOldPassword}
              secureTextEntry
              autoFocus
            />
            <TextInput
              style={styles.modalInput}
              placeholder="请输入新密码（至少6位）"
              placeholderTextColor="#999"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            <TextInput
              style={styles.modalInput}
              placeholder="请再次输入新密码"
              placeholderTextColor="#999"
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
              secureTextEntry
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowPasswordModal(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleChangePassword}
              >
                <Text style={styles.modalConfirmText}>确认</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 12,
  },
  notLoggedCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginTop: 20,
  },
  notLoggedEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  notLoggedTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  notLoggedDesc: {
    fontSize: 14,
    color: '#999',
    marginBottom: 24,
    textAlign: 'center',
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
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
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 26,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  userMeta: {
    fontSize: 13,
    color: '#999',
  },
  menuArrow: {
    fontSize: 20,
    color: '#CCC',
  },
  // 数据统计卡片
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#F5F5F5',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  menuList: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  menuSubTitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  menuDivider: {
    height: 8,
    backgroundColor: '#F5F5F5',
  },
  badge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: '#CCC',
    marginTop: 24,
    marginBottom: 20,
  },
  // 设置弹窗样式
  settingsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  settingsSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 34,
  },
  settingsHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E5E5',
    alignSelf: 'center',
    marginBottom: 16,
  },
  settingsTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  settingsIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  settingsText: {
    fontSize: 16,
    color: '#333',
  },
  dangerText: {
    color: '#FF3B30',
  },
  settingsCancelBtn: {
    marginTop: 16,
    paddingVertical: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsCancelText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  // 修改密码弹窗样式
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
