/**
 * 儿童选择页面
 * 用于选择当前操作的儿童（绑定到设备的儿童、查看的儿童数据等）
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, alert } from '@/store';
import {
  type ChildListItem,
  type ChildGender,
  calculateAge,
} from '@/api/childApi';

const GENDER_EMOJI: Record<ChildGender, string> = {
  1: '👦',
  2: '👧',
  3: '🧒',
};

export default function ChildSelectPage() {
  const router = useRouter();
  const { children, currentChild, fetchChildren, selectChild, isLoading } =
    useChildStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchChildren();
    setRefreshing(false);
  }, [fetchChildren]);

  const handleSelect = useCallback(
    async (child: ChildListItem) => {
      await selectChild(child.id);
      alert.show('已选择', `当前儿童：${child.childName}`, [
        {
          text: '确定',
          onPress: () => router.back(),
        },
      ]);
    },
    [selectChild, router],
  );

  const renderChild = (child: ChildListItem) => {
    const isSelected = currentChild?.id === child.id;
    const emoji = child.gender ? GENDER_EMOJI[child.gender] : '🧒';
    const age = child.age ?? calculateAge(child.birthDate);

    return (
      <TouchableOpacity
        key={child.id}
        style={[styles.card, isSelected && styles.cardSelected]}
        activeOpacity={0.7}
        onPress={() => handleSelect(child)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{emoji}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{child.childName}</Text>
          <Text style={styles.meta}>
            {age > 0 ? `${age} 岁` : '未填生日'}
            {child.boundDevices ? ` · ${child.boundDevices} 台设备` : ''}
          </Text>
          {child.personality ? (
            <Text style={styles.personality} numberOfLines={1}>
              {child.personality}
            </Text>
          ) : null}
        </View>
        <View style={styles.right}>
          {isSelected ? (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>已选</Text>
            </View>
          ) : (
            <Text style={styles.arrow}>›</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>选择儿童</Text>
        <TouchableOpacity
          style={styles.headerAction}
          onPress={() => router.push('/childManage' as any)}
        >
          <Text style={styles.headerActionText}>管理</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tipBar}>
        <Text style={styles.tipText}>
          选择要操作的儿童，AI对话、习惯任务、积分等数据将与该儿童绑定
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {children.length === 0 && !isLoading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emoji}>👶</Text>
            <Text style={styles.emptyText}>还没有可选择的儿童档案</Text>
            <Text style={styles.hint}>请先到儿童管理中添加儿童档案</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/childManage' as any)}
            >
              <Text style={styles.addButtonText}>前往添加</Text>
            </TouchableOpacity>
          </View>
        ) : (
          children.map(renderChild)
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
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
  headerAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerActionText: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '500',
  },
  tipBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#E3F2FD',
  },
  tipText: {
    fontSize: 13,
    color: '#007AFF',
    lineHeight: 18,
  },
  content: {
    padding: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: '#999',
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 26,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  meta: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  personality: {
    fontSize: 12,
    color: '#999',
  },
  right: {
    marginLeft: 8,
  },
  arrow: {
    fontSize: 22,
    color: '#CCC',
  },
  selectedBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#007AFF',
  },
  selectedBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
