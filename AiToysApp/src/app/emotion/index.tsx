/**
 * 情绪记录页面（独立页面入口，与弹窗共用同一数据源 api/emotion）
 */

import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { EMOTION_LIST, EMOTION_META, emotionStore, type EmotionTag } from '@/api/emotionApi';
import { toast } from '@/store/useToastStore';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
export default function EmotionRecordPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { currentChild } = useChildStore();

  const [selectedEmotion, setSelectedEmotion] = useState<EmotionTag | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    if (!selectedEmotion) {
      return;
    }
    if (!currentChild) {
      return;
    }
    setSaving(true);
    try {
      await emotionStore.addRecord(
        currentChild.id,
        selectedEmotion,
        note.trim() || undefined,
      );
      // 保存成功：在页面里给出明确反馈，再返回上一页
      const emotionLabel = EMOTION_META[selectedEmotion]?.label ?? '情绪';
      toast.success('记录成功', `已记录「${emotionLabel}」`);
      router.back();
    } catch {
      setSaving(false);
      toast.error('保存失败', '请稍后再试');
    }
  }, [selectedEmotion, note, currentChild, router]);

  const goHistory = useCallback(() => {
    router.replace('/emotion/history');
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>情绪记录</Text>
        <TouchableOpacity style={styles.headerHistoryBtn} onPress={goHistory}>
          <Text style={styles.headerHistoryText}>历史</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleSection}>
          <Text style={styles.title}>今天感觉怎么样？</Text>
          <Text style={styles.subtitle}>记录此刻的情绪，帮助更好地了解孩子</Text>
        </View>

        <View style={styles.emotionGrid}>
          {EMOTION_LIST.map((item) => {
            const isSelected = selectedEmotion === item.key;
            const meta = EMOTION_META[item.key];
            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.emotionCard,
                  isSelected && { backgroundColor: meta.color + '33', borderColor: meta.color },
                ]}
                onPress={() => setSelectedEmotion(item.key)}
                activeOpacity={0.7}
              >
                <Text style={styles.emotionEmoji}>{item.emoji}</Text>
                <Text style={[styles.emotionLabel, isSelected && { color: meta.color }]}>
                  {item.label}
                </Text>
                <Text style={styles.emotionDesc}>{item.desc}</Text>
                {isSelected && (
                  <View style={[styles.checkBadge, { backgroundColor: meta.color }]}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.noteSection}>
          <Text style={styles.noteLabel}>写点什么（可选）</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="描述一下此刻的心情..."
            placeholderTextColor={c.textTertiary}
            multiline
            numberOfLines={4}
            value={note}
            onChangeText={setNote}
            maxLength={200}
          />
          <Text style={styles.noteCount}>{note.length}/200</Text>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, !selectedEmotion && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving || !selectedEmotion}
        >
          {saving ? (
            <ActivityIndicator color={c.textInverse} />
          ) : (
            <Text style={styles.saveBtnText}>保存记录</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cardAlt },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 28, color: c.textPrimary, fontWeight: '300', marginTop: -2 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },
  headerHistoryBtn: {
    minWidth: 36,
    height: 32,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  headerHistoryText: { fontSize: 15, color: c.info, fontWeight: '500' },
  scroll: { padding: 16, paddingBottom: 40 },
  titleSection: { marginBottom: 24, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: c.textPrimary, marginBottom: 8 },
  subtitle: { fontSize: 14, color: c.textSecondary },
  emotionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 24,
  },
  emotionCard: {
    width: '30%',
    margin: '1.5%',
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emotionEmoji: { fontSize: 36, marginBottom: 6 },
  emotionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 2,
  },
  emotionDesc: { fontSize: 11, color: c.textTertiary },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: c.textInverse, fontSize: 12, fontWeight: '700' },
  noteSection: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  noteLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 12,
  },
  noteInput: {
    backgroundColor: c.cardAlt,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: c.textPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  noteCount: {
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'right',
    marginTop: 8,
  },
  saveBtn: {
    backgroundColor: c.info,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: c.borderStrong },
  saveBtnText: { color: c.textInverse, fontSize: 16, fontWeight: '600' },
});

const useStyles = createThemedStyles(makeStyles);
