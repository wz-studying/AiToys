/**
 * 儿童管理页面
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/common';
import { ScenarioEmpty } from '@/components/common/ScenarioEmpty';
import { SkeletonList } from '@/components/common/Skeleton';
import { useChildStore, alert } from '@/store';
import { getGenderLabel, calculateAge } from '@/api/child';
import { PAGE_TITLE } from '@/copy/messages';
import type { ChildListItem } from '@/api/child';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

export default function ChildManagePage() {
  const router = useRouter();
  const {
    children,
    currentChild,
    isLoading,
    fetchChildren,
    selectChild,
    deleteChild,
  } = useChildStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchChildren();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchChildren();
    setRefreshing(false);
  };

  const handleSelect = async (child: ChildListItem) => {
    await selectChild(child.id);
  };

  const handleDelete = (child: ChildListItem) => {
    alert.confirm(
      '删除确认',
      `确定要删除 ${child.childName} 的档案吗？`,
      async () => {
        await deleteChild(child.id);
      }
    );
  };

  const getGenderIcon = (gender: number | undefined) => {
    switch (gender) {
      case 1:
        return '👦';
      case 2:
        return '👧';
      default:
        return '👶';
    }
  };

  const getStatusBadge = (item: ChildListItem) => {
    // 暂无 status 字段，暂时用占位颜色
    return { label: '正常', color: palette.success, bg: palette.successLight };
  };

  const renderChild = ({ item }: { item: ChildListItem }) => (
    <TouchableOpacity
      style={[
        styles.childCard,
        currentChild?.id === item.id && styles.childCardActive,
      ]}
      onPress={() => handleSelect(item)}
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.childAvatar}>
        <Text style={styles.avatarText}>{getGenderIcon(item.gender)}</Text>
      </View>
      <View style={styles.childInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.childName}>{item.childName}</Text>
          {currentChild?.id === item.id && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedText}>当前</Text>
            </View>
          )}
        </View>
        <Text style={styles.childAge}>
          {getGenderLabel(item.gender)} · {calculateAge(item.birthDate)}岁
        </Text>
        <Text style={styles.childDevices}>
          已绑定 {item.boundDevices} 个设备
        </Text>
      </View>
      <TouchableOpacity
        style={styles.editButton}
        onPress={() => router.push(`/ChildManage/${item.id}` as any)}
      >
        <Text style={styles.editText}>编辑</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{PAGE_TITLE.ChildManage ?? '儿童管理'}</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/ChildManage/create' as any)}
        >
          <Text style={styles.addBtnText}>＋</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={children}
        renderItem={renderChild}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <ScenarioEmpty
            icon="👶"
            title="还没有添加儿童"
            description="点击下方按钮添加孩子的档案吧"
            actionText="添加儿童档案"
            onAction={() => router.push('/ChildManage/create' as any)}
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      <View style={styles.footer}>
        <Button
          title="添加儿童档案"
          onPress={() => router.push('/ChildManage/create' as any)}
          style={styles.addButton}
        />
      </View>

      {isLoading && (require('@/components/common/LoadingKit') as any).PageLoading({ visible: isLoading, text: '加载中...' })}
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: palette.text.inverse,
    fontSize: 22,
    fontWeight: '300',
    lineHeight: 24,
  },
  listContent: {
    padding: 12,
    flexGrow: 1,
  },
  childCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  childCardActive: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  childAvatar: {
    width: 48,
    height: 48,
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 24,
  },
  childInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  childName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  selectedBadge: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 6,
  },
  selectedText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '500',
  },
  childAge: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  childDevices: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  editButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  editText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  footer: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  addButton: {},
});
