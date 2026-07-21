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
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, useChildStore, useAlertStore } from '@/store';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isLoggedIn, initialize, logout } = useAuthStore();
  const { children, fetchChildren } = useChildStore();
  const { alerts, fetchAlerts } = useAlertStore();

  const [unread, setUnread] = useState(0);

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

  const menuItems = [
    {
      icon: '👶',
      title: '儿童管理',
      subTitle: `${children.length} 个档案`,
      route: '/ChildManage',
    },
    {
      icon: '📱',
      title: '设备管理',
      subTitle: '绑定/解绑设备',
      route: '/DeviceBind',
    },
    {
      icon: '🔔',
      title: '通知消息',
      subTitle: unread > 0 ? `${unread} 条未读` : '暂无未读',
      route: '/Notice',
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

        {/* 菜单列表 */}
        <View style={styles.menuList}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => router.push(item.route)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubTitle}>{item.subTitle}</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 版本信息 */}
        <Text style={styles.version}>AiToys v1.0.0</Text>
      </ScrollView>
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
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: '#CCC',
    marginTop: 24,
    marginBottom: 20,
  },
});
