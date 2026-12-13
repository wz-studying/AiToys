/**
 * 儿童档案管理页面
 * 展示当前用户的全部儿童档案，支持新增/编辑/删除
 */

import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, Modal, Platform, KeyboardAvoidingView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, alert } from '@/store';

import { type ChildListItem, type ChildGender, type ChildStatus, formatAge, getGenderLabel, getStatusLabel } from '@/api/childApi';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

const GENDERS: { value: ChildGender; label: string; emoji: string }[] = [
  { value: 1, label: '男', emoji: '👦' },
  { value: 2, label: '女', emoji: '👧' },
];

interface ChildFormState {
  visible: boolean;
  childId: number | null;
  childName: string;
  birthDate: string;
  gender: ChildGender | undefined;
  personality: string;
  status: ChildStatus;
}

const emptyForm: ChildFormState = {
  visible: false,
  childId: null,
  childName: '',
  birthDate: '',
  gender: undefined,
  personality: '',
  status: 1,
};

export default function ChildManagePage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { children, fetchChildren, createChild, updateChild, deleteChild, isLoading } =
    useChildStore();
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState<ChildFormState>(emptyForm);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchChildren();
    setRefreshing(false);
  }, [fetchChildren]);

  const openCreateModal = useCallback(() => {
    setForm({ ...emptyForm, visible: true });
  }, []);

  const openEditModal = useCallback((child: ChildListItem) => {
    setForm({
      visible: true,
      childId: child.id,
      childName: child.childName || '',
      birthDate: child.birthDate || '',
      gender: child.gender,
      personality: child.personality || '',
      status: child.status,
    });
  }, []);

  const closeModal = useCallback(() => {
    setForm((f) => ({ ...f, visible: false }));
  }, []);

  const handleSave = useCallback(async () => {
    const name = form.childName.trim();
    if (!name) {
      alert.show('提示', '请输入儿童姓名');
      return;
    }
    if (name.length > 30) {
      alert.show('提示', '儿童姓名不能超过30个字符');
      return;
    }
    if (form.birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(form.birthDate)) {
      alert.show('提示', '出生日期格式应为 YYYY-MM-DD');
      return;
    }
    if (form.birthDate) {
      const inputDate = new Date(form.birthDate);
      if (Number.isNaN(inputDate.getTime())) {
        alert.show('提示', '出生日期不合法');
        return;
      }
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (inputDate.getTime() > todayStart.getTime()) {
        alert.show('提示', '出生日期不能晚于今天');
        return;
      }
      const age = today.getFullYear() - inputDate.getFullYear();
      const monthDiff = today.getMonth() - inputDate.getMonth();
      const dayDiff = today.getDate() - inputDate.getDate();
      const realAge =
        monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? age - 1 : age;
      if (realAge > 18) {
        alert.show('提示', '儿童年龄不能超过18岁');
        return;
      }
    }

    const payload = {
      childName: name,
      birthDate: form.birthDate || undefined,
      gender: form.gender,
      personality: form.personality.trim() || undefined,
    };

    let success = false;
    if (form.childId) {
      success = await updateChild({
        id: form.childId,
        ...payload,
        status: form.status,
      });
    } else {
      const result = await createChild(payload);
      success = result !== null;
    }

    if (success) {
      closeModal();
      alert.show('成功', form.childId ? '修改成功' : '创建成功');
    } else {
      alert.show('失败', form.childId ? '修改失败，请稍后重试' : '创建失败，请稍后重试');
    }
  }, [form, createChild, updateChild, closeModal]);

  const handleDelete = useCallback(
    (child: ChildListItem) => {
      alert.confirm('删除档案', `确定要删除「${child.childName}」的档案吗？此操作无法恢复`, async () => {
        const success = await deleteChild(child.id);
        if (success) {
          alert.show('成功', '档案已删除');
        } else {
          alert.show('失败', '删除失败，请稍后重试');
        }
      });
    },
    [deleteChild],
  );

  const renderChildCard = (child: ChildListItem) => {
    const genderInfo = GENDERS.find((g) => g.value === child.gender);
    const ageText = formatAge(child.birthDate);
    return (
      <View key={child.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{genderInfo?.emoji ?? '🧒'}</Text>
          </View>
          <View style={styles.cardInfo}>
            <View style={styles.cardNameRow}>
              <Text style={styles.cardName}>{child.childName}</Text>
              {child.status !== 1 && (
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText}>{getStatusLabel(child.status)}</Text>
                </View>
              )}
            </View>
            <Text style={styles.cardMeta}>
              {genderInfo?.label ?? '未知'} · {ageText}
            </Text>
            {child.personality ? (
              <Text style={styles.cardPersonality} numberOfLines={2}>
                {child.personality}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.cardStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{child.boundDevices ?? 0}</Text>
            <Text style={styles.statLabel}>绑定设备</Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnSecondary]}
            onPress={() => openEditModal(child)}
          >
            <Text style={styles.actionBtnSecondaryText}>编辑</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnDanger]}
            onPress={() => handleDelete(child)}
          >
            <Text style={styles.actionBtnDangerText}>删除</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>儿童管理</Text>
        <TouchableOpacity style={styles.headerAction} onPress={openCreateModal}>
          <Text style={styles.headerActionText}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {children.length === 0 && !isLoading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emoji}>👶</Text>
            <Text style={styles.emptyText}>暂无儿童档案</Text>
            <Text style={styles.hint}>点击右上角"添加"创建第一个儿童档案</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={openCreateModal}>
              <Text style={styles.emptyButtonText}>立即添加</Text>
            </TouchableOpacity>
          </View>
        ) : (
          children.map(renderChildCard)
        )}
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* 新增/编辑弹窗 */}
      <Modal
        visible={form.visible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {form.childId ? '编辑儿童档案' : '添加儿童档案'}
            </Text>

            <Text style={styles.label}>姓名 <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="请输入儿童姓名"
              placeholderTextColor={c.textTertiary}
              value={form.childName}
              onChangeText={(v) => setForm((f) => ({ ...f, childName: v }))}
              maxLength={30}
            />

            <Text style={styles.label}>性别</Text>
            <View style={styles.genderRow}>
              {GENDERS.map((g) => (
                <TouchableOpacity
                  key={g.value}
                  style={[
                    styles.genderChip,
                    form.gender === g.value && styles.genderChipActive,
                  ]}
                  onPress={() => setForm((f) => ({ ...f, gender: g.value }))}
                >
                  <Text style={styles.genderEmoji}>{g.emoji}</Text>
                  <Text
                    style={[
                      styles.genderLabel,
                      form.gender === g.value && styles.genderLabelActive,
                    ]}
                  >
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>出生日期 <Text style={styles.optional}>(不能晚于今天)</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD（可选）"
              placeholderTextColor={c.textTertiary}
              value={form.birthDate}
              onChangeText={(v) => setForm((f) => ({ ...f, birthDate: v }))}
              maxLength={10}
            />

            <Text style={styles.label}>性格特点</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="描述孩子的性格、爱好，用于AI调整对话语气"
              placeholderTextColor={c.textTertiary}
              value={form.personality}
              onChangeText={(v) => setForm((f) => ({ ...f, personality: v }))}
              multiline
              numberOfLines={3}
              maxLength={200}
            />

            {form.childId ? (
              <>
                <Text style={styles.label}>档案状态</Text>
                <View style={styles.statusRow}>
                  {([1, 2, 3] as ChildStatus[]).map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[
                        styles.statusChip,
                        form.status === s && styles.statusChipActive,
                      ]}
                      onPress={() => setForm((f) => ({ ...f, status: s }))}
                    >
                      <Text
                        style={[
                          styles.statusLabel,
                          form.status === s && styles.statusLabelActive,
                        ]}
                      >
                        {getStatusLabel(s)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : null}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={closeModal}
              >
                <Text style={styles.modalBtnCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnConfirm]}
                onPress={handleSave}
                disabled={isLoading}
              >
                <Text style={styles.modalBtnConfirmText}>
                  {form.childId ? '保存' : '创建'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.cardAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: c.info,
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  headerAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerActionText: {
    fontSize: 15,
    color: c.info,
    fontWeight: '600',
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
    color: c.textSecondary,
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: c.textTertiary,
    marginBottom: 20,
  },
  emptyButton: {
    backgroundColor: c.info,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyButtonText: {
    color: c.textInverse,
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: c.tints.ice,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 28,
  },
  cardInfo: {
    flex: 1,
  },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
  },
  statusBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: c.tints.orange,
  },
  statusBadgeText: {
    fontSize: 11,
    color: c.warningText,
  },
  cardMeta: {
    fontSize: 13,
    color: c.textSecondary,
    marginBottom: 4,
  },
  cardPersonality: {
    fontSize: 13,
    color: c.textTertiary,
    lineHeight: 18,
  },
  cardStats: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: c.divider,
    marginBottom: 10,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: c.textTertiary,
  },
  cardActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionBtnSecondary: {
    backgroundColor: c.tints.ice,
    marginRight: 8,
  },
  actionBtnSecondaryText: {
    color: c.info,
    fontSize: 14,
    fontWeight: '500',
  },
  actionBtnDanger: {
    backgroundColor: c.dangerTint,
    marginLeft: 8,
  },
  actionBtnDangerText: {
    color: c.danger,
    fontSize: 14,
    fontWeight: '500',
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
    backgroundColor: c.overlay,
  },
  modalContent: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: c.textSecondary,
    marginBottom: 8,
    fontWeight: '500',
  },
  required: {
    color: c.danger,
  },
  optional: {
    color: c.textTertiary,
    fontSize: 12,
    fontWeight: '400',
  },
  input: {
    backgroundColor: c.cardAlt,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 14,
    color: c.textPrimary,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  genderRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  genderChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: c.cardAlt,
    marginHorizontal: 4,
  },
  genderChipActive: {
    backgroundColor: c.tints.sky,
    borderWidth: 1,
    borderColor: c.info,
  },
  genderEmoji: {
    fontSize: 18,
    marginRight: 4,
  },
  genderLabel: {
    fontSize: 14,
    color: c.textSecondary,
  },
  genderLabelActive: {
    color: c.info,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statusChipActive: {
    backgroundColor: c.tints.sky,
    borderWidth: 1,
    borderColor: c.info,
  },
  statusLabel: {
    fontSize: 14,
    color: c.textSecondary,
  },
  statusLabelActive: {
    color: c.info,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 8,
  },
  modalBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
  },
  modalBtnCancel: {
    backgroundColor: c.cardAlt,
    marginRight: 8,
  },
  modalBtnCancelText: {
    fontSize: 15,
    color: c.textSecondary,
  },
  modalBtnConfirm: {
    backgroundColor: c.info,
    marginLeft: 8,
  },
  modalBtnConfirmText: {
    fontSize: 15,
    color: c.textInverse,
    fontWeight: '600',
  },
});

const useStyles = createThemedStyles(makeStyles);
