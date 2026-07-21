/**
 * 首页 Tab
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useAuthStore } from '@/store';
import { calculateAge } from '@/api/child';

export default function HomeScreen() {
  const router = useRouter();
  const { children, currentChild, fetchChildren, selectChild } = useChildStore();
  const { isLoggedIn } = useAuthStore();

  useEffect(() => {
    if (isLoggedIn) {
      fetchChildren();
    }
  }, [isLoggedIn, fetchChildren]);

  const handleQuickAdd = () => {
    if (!isLoggedIn) {
      router.push('/Login');
      return;
    }
    router.push('/ChildManage');
  };

  const handleSelectCurrent = async () => {
    if (children.length === 0) {
      router.push('/ChildManage');
      return;
    }
    if (children.length === 1) {
      await selectChild(children[0].id);
      return;
    }
    router.push('/ChildSelect');
  };

  const renderCurrentChild = () => {
    if (currentChild) {
      return (
        <View style={styles.currentRow}>
          <View style={styles.currentAvatar}>
            <Text style={styles.currentAvatarText}>🧒</Text>
          </View>
          <View style={styles.currentInfo}>
            <Text style={styles.currentName}>{currentChild.name}</Text>
            <Text style={styles.currentMeta}>
              {currentChild.age && currentChild.age > 0 ? `${currentChild.age} 岁` : '未填生日'}
            </Text>
          </View>
          <Text style={styles.switchText}>切换 ›</Text>
        </View>
      );
    }
    if (children.length > 0) {
      const first = children[0];
      const age = first.age ?? calculateAge(first.birthDate);
      return (
        <TouchableOpacity style={styles.currentRow} onPress={handleSelectCurrent}>
          <View style={styles.currentAvatar}>
            <Text style={styles.currentAvatarText}>🧒</Text>
          </View>
          <View style={styles.currentInfo}>
            <Text style={styles.currentName}>{first.childName}</Text>
            <Text style={styles.currentMeta}>{age > 0 ? `${age} 岁` : '未填生日'}</Text>
          </View>
          <Text style={styles.switchText}>选择 ›</Text>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity style={styles.emptyCard} onPress={handleQuickAdd}>
        <Text style={styles.emoji}>👶</Text>
        <Text style={styles.emptyText}>点击添加儿童档案</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>欢迎使用</Text>
          <Text style={styles.appName}>AiToys</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>当前儿童</Text>
            {children.length > 1 ? (
              <TouchableOpacity onPress={() => router.push('/ChildSelect')}>
                <Text style={styles.cardAction}>切换</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {renderCurrentChild()}
        </View>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/DeviceBind')}
        >
          <Text style={styles.cardTitle}>设备状态</Text>
          <View style={styles.emptyCard}>
            <Text style={styles.emoji}>🎮</Text>
            <Text style={styles.emptyText}>点击绑定智能玩具设备</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>快捷入口</Text>
          <View style={styles.actionGrid}>
            <TouchableOpacity style={styles.actionItem}>
              <Text style={styles.actionIcon}>💬</Text>
              <Text style={styles.actionText}>AI对话</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionItem}>
              <Text style={styles.actionIcon}>📋</Text>
              <Text style={styles.actionText}>习惯打卡</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionItem}>
              <Text style={styles.actionIcon}>🪑</Text>
              <Text style={styles.actionText}>坐姿监测</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionItem}>
              <Text style={styles.actionIcon}>🔔</Text>
              <Text style={styles.actionText}>通知</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 16,
    color: '#666',
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#007AFF',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  cardAction: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  currentAvatarText: {
    fontSize: 26,
  },
  currentInfo: {
    flex: 1,
  },
  currentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  currentMeta: {
    fontSize: 13,
    color: '#666',
  },
  switchText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  quickActions: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionItem: {
    width: '50%',
    padding: 6,
  },
  actionIcon: {
    fontSize: 32,
    textAlign: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 20,
  },
  actionText: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    marginTop: 8,
  },
};
