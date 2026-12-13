import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { spacing } from '@/styles/designTokens';
import { useHabitEditStyles } from '@/features/habit/edit/styles';
import { useHabitEdit } from '@/features/habit/edit/useHabitEdit';
import { HabitEditForm } from '@/features/habit/edit/components/habitEditForm';

export default function HabitEditScreen() {
  const styles = useHabitEditStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const habitId = Number(params.id ?? '');

  const e = useHabitEdit(habitId);

  if (e.loading || !e.form) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.loadingText}>加载中…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!e.habit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={styles.headerIcon}>
            <Text style={styles.headerBack}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑习惯</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>🤔</Text>
          <Text style={styles.emptyText}>未找到该习惯</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={e.close} hitSlop={10} style={styles.headerIcon}>
            <Text style={styles.headerBack}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>编辑习惯</Text>
          <TouchableOpacity
            onPress={e.save}
            hitSlop={10}
            style={styles.headerIcon}
            disabled={!e.canSubmit}
          >
            <Text style={[styles.headerSave, !e.canSubmit && styles.headerSaveDisabled]}>
              保存
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <HabitEditForm form={e.form} patch={e.patch} />

          <View style={{ marginTop: spacing.xl }}>
            <TouchableOpacity style={styles.deleteBtn} onPress={e.remove} activeOpacity={0.85}>
              <Text style={styles.deleteBtnText}>🗑 删除此习惯</Text>
            </TouchableOpacity>
            <Text style={styles.deleteHint}>
              删除后该习惯的所有打卡记录将一同移除，无法恢复
            </Text>
          </View>

          <View style={{ height: 60 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
