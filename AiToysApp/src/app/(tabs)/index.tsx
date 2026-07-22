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
import { TodayTasks } from '@/components/business';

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
        <TouchableOpacity
          style={styles.currentRow}
          onPress={() => {
            if (children.length > 1) {
              router.push('/ChildSelect');
            }
          }}
        >
          <View style={styles.currentAvatar}>
            <Text style={styles.currentAvatarText}>
              {currentChild.gender === 1 ? '👦' : currentChild.gender === 2 ? '👧' : '🧒'}
            </Text>
          </View>
          <View style={styles.currentInfo}>
            <Text style={styles.currentName}>{currentChild.name}</Text>
            <Text style={styles.currentMeta}>
              {currentChild.age && currentChild.age > 0 ? `${currentChild.age} 岁` : '未填生日'}
            </Text>
          </View>
          {children.length > 1 ? (
            <Text style={styles.switchText}>切换 ›</Text>
          ) : null}
        </TouchableOpacity>
      );
    }
    if (children.length > 0) {
      const first = children[0];
      const age = first.age ?? calculateAge(first.birthDate);
      return (
        <TouchableOpacity style={styles.currentRow} onPress={handleSelectCurrent}>
          <View style={styles.currentAvatar}>
            <Text style={styles.currentAvatarText}>
              {first.gender === 1 ? '👦' : first.gender === 2 ? '👧' : '🧒'}
            </Text>
          </View>
          <View style={styles.currentInfo}>
            <Text style={styles.currentName}>{first.name}</Text>
            <Text style={styles.currentMeta}>{age > 0 ? `${age} 岁` : '未填生日'}</Text>
          </View>
          {children.length > 1 ? (
            <Text style={styles.switchText}>切换 ›</Text>
          ) : (
            <Text style={styles.switchText}>选择 ›</Text>
          )}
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
          </View>
          {renderCurrentChild()}
        </View>

        {/* 今日任务卡片 */}
        {currentChild && <TodayTasks compact />}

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
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => router.push('/habits')}
            >
              <Text style={styles.actionIcon}>📋</Text>
              <Text style={styles.actionText}>习惯打卡</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => router.push('/habits')}
            >
              <Text style={styles.actionIcon}>💬</Text>
              <Text style={styles.actionText}>AI对话</Text>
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
    backgroundColor: '#F5F7FA',
  } as const,
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  } as const,
  welcomeSection: {
    marginBottom: 20,
  } as const,
  welcomeText: {
    fontSize: 16,
    color: '#666',
  } as const,
  appName: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#007AFF',
    marginTop: 4,
  } as const,
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  } as const,
  cardHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 12,
  } as const,
  cardTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#333',
  } as const,
  currentRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  } as const,
  currentAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  } as const,
  currentAvatarText: {
    fontSize: 26,
  } as const,
  currentInfo: {
    flex: 1,
  } as const,
  currentName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#333',
    marginBottom: 4,
  } as const,
  currentMeta: {
    fontSize: 13,
    color: '#666',
  } as const,
  switchText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500' as const,
  } as const,
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 20,
  } as const,
  emoji: {
    fontSize: 32,
    marginBottom: 8,
  } as const,
  emptyText: {
    fontSize: 14,
    color: '#999',
  } as const,
  quickActions: {
    marginTop: 2,
  } as const,
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#333',
    marginBottom: 12,
  } as const,
  actionGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
  } as const,
  actionItem: {
    width: '50%',
    padding: 6,
  } as const,
  actionIcon: {
    fontSize: 32,
    textAlign: 'center' as const,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 20,
  } as const,
  actionText: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center' as const,
    marginTop: 8,
  } as const,
};
